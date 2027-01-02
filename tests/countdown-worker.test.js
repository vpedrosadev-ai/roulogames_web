// Pruebas de Cuenta Atrás sobre worker.js con una D1 simulada en memoria.
// server.js guarda las salas en un Map y no puede sufrir escrituras simultáneas;
// este riesgo solo existe en el worker, donde cada petición lee, modifica y guarda.
import test from "node:test";
import assert from "node:assert/strict";
import worker from "../worker.js";

// La latencia es lo que hace coincidir las peticiones: todas leen la misma versión
// antes de que ninguna haya guardado.
function createFakeD1(latencyMs = 15) {
  const rows = new Map();
  const wait = () => new Promise((resolve) => setTimeout(resolve, latencyMs * (0.5 + Math.random())));
  return {
    rows,
    prepare(sql) {
      let args = [];
      const statement = {
        bind(...values) {
          args = values;
          return statement;
        },
        async first() {
          await wait();
          const row = rows.get(args[0]);
          return row ? { ...row } : null;
        },
        async run() {
          await wait();
          if (sql.startsWith("INSERT")) {
            const [key, stateJson, updatedAt] = args;
            if (rows.has(key)) return { meta: { changes: 0 } };
            rows.set(key, { stateJson, updatedAt });
            return { meta: { changes: 1 } };
          }
          if (sql.startsWith("UPDATE")) {
            const [stateJson, updatedAt, key, expected] = args;
            if (rows.get(key)?.updatedAt !== expected) return { meta: { changes: 0 } };
            rows.set(key, { stateJson, updatedAt });
            return { meta: { changes: 1 } };
          }
          if (sql.startsWith("DELETE")) return { meta: { changes: rows.delete(args[0]) ? 1 : 0 } };
          throw new Error(`SQL no simulado: ${sql}`);
        }
      };
      return statement;
    }
  };
}

async function post(env, path, body) {
  const response = await worker.fetch(new Request(`https://test.local${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  }), env);
  return { status: response.status, payload: await response.json() };
}

for (const total of [8, 20]) {
  test(`${total} jugadores: todos entran aunque se unan en el mismo instante`, async () => {
    // Varias repeticiones: un choque depende del azar y una sola podría salir bien.
    for (let run = 0; run < 5; run += 1) {
      const env = { LEADERBOARD_DB: createFakeD1() };
      const created = await post(env, "/api/countdown/rooms", { roomName: "Sala", playerName: "J1" });
      assert.equal(created.status, 201);
      const joins = await Promise.all(Array.from({ length: total - 1 }, (_, index) => (
        post(env, "/api/countdown/rooms/Sala/join", { playerName: `J${index + 2}` })
      )));
      assert.deepEqual(joins.map((join) => join.status), Array(total - 1).fill(201));
      const room = JSON.parse(env.LEADERBOARD_DB.rows.get("countdown:sala").stateJson);
      assert.equal(room.players.length, total);
      // Nadie pisa a nadie: nombres y asientos únicos.
      assert.equal(new Set(room.players.map((player) => player.name)).size, total);
      assert.equal(new Set(room.players.map((player) => player.seatNumber)).size, total);
    }
  });
}
