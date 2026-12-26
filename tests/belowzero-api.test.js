// Bajo Cero por HTTP en los dos backends: server.js en un proceso real y worker.js con
// una base D1 en memoria. Las mismas pruebas para ambos detectan si se desincronizan.
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import worker from "../worker.js";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
// Distinto del de los otros *-api.test.js: node --test ejecuta los archivos en paralelo.
const PORT = 3095;
let serverProcess = null;

before(async () => {
  serverProcess = spawn(process.execPath, [path.join(root, "server.js")], {
    env: { ...process.env, PORT: String(PORT) },
    stdio: "ignore"
  });
  for (let attempt = 0; attempt < 100; attempt += 1) {
    try {
      await fetch(`http://127.0.0.1:${PORT}/api/belowzero/rooms`);
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }
  throw new Error("El servidor de pruebas no arrancó");
});

after(() => {
  serverProcess?.kill();
});

// Lo justo de D1 para las consultas de salas, con el UPDATE condicionado a la versión.
function fakeD1() {
  const rows = new Map();
  const stats = { writes: 0 };
  const run = (sql, args) => {
    let changes = 0;
    if (sql.startsWith("INSERT")) {
      const [key, stateJson, updatedAt] = args;
      if (!rows.has(key)) { rows.set(key, { stateJson, updatedAt }); changes = 1; }
    } else if (sql.startsWith("UPDATE")) {
      const [stateJson, updatedAt, key, previous] = args;
      if (rows.get(key)?.updatedAt === previous) { rows.set(key, { stateJson, updatedAt }); changes = 1; }
    } else if (sql.startsWith("DELETE")) changes = rows.delete(args[0]) ? 1 : 0;
    stats.writes += changes;
    return { meta: { changes } };
  };
  return {
    rows,
    stats,
    prepare: (sql) => ({
      bind: (...args) => ({
        first: async () => rows.get(args[0]) || null,
        run: async () => run(sql, args)
      })
    })
  };
}

const d1 = fakeD1();
// Las rutas desconocidas acaban en los archivos estáticos.
const env = { LEADERBOARD_DB: d1, ASSETS: { fetch: async () => new Response("{}", { status: 404 }) } };
const backends = {
  node: (url, init) => fetch(`http://127.0.0.1:${PORT}${url}`, init),
  worker: (url, init) => worker.fetch(new Request(`https://roulo.test${url}`, init), env, {})
};

function client(send) {
  const api = async (method, url, body) => {
    const response = await send(url, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined
    });
    return { status: response.status, headers: response.headers, payload: await response.json() };
  };
  const base = "/api/belowzero/rooms";
  return {
    api,
    base,
    act: (room, session, action, body = {}) => api("POST", `${base}/${room}/${action}`, { playerId: session.id, token: session.token, ...body }),
    read: (room, session) => api("GET", `${base}/${room}?playerId=${session.id}&token=${session.token}`),
    async create(room, count, extra = {}) {
      const created = await api("POST", base, { roomName: room, playerName: "P1", ...extra });
      assert.equal(created.status, 201);
      const sessions = [created.payload.player];
      for (let index = 2; index <= count; index += 1) {
        const joined = await api("POST", `${base}/${room}/join`, { playerName: `P${index}` });
        assert.equal(joined.status, 201);
        sessions.push(joined.payload.player);
      }
      return sessions;
    }
  };
}

function assertPrivate(payload, viewerId) {
  ["deck", "discard", "finalQueue", "recentActions"].forEach((key) => assert.equal(key in payload, false));
  if (payload.turnId !== viewerId) assert.equal(payload.drawn, null);
  payload.players.forEach((player) => {
    assert.equal("token" in player, false);
    player.cells.forEach((cell) => { if (cell && !cell.up) assert.deepEqual(cell, { up: false }); });
  });
}

for (const [name, send] of Object.entries(backends)) {
  const http = client(send);

  test(`${name}: sin sesión válida no se devuelve la sala, y la respuesta no se cachea`, async () => {
    const sessions = await http.create("Frio", 2);
    assert.equal((await http.api("GET", `${http.base}/Frio`)).status, 401);
    assert.equal((await http.read("Frio", { id: sessions[0].id, token: "malo" })).status, 401);
    assert.equal((await http.read("NoExiste", sessions[0])).status, 404);
    assert.equal((await http.api("POST", http.base, { roomName: "Frio", playerName: "Otro" })).status, 409);
    assert.equal((await http.api("POST", http.base, { roomName: "", playerName: "" })).status, 400);
    const ok = await http.read("Frio", sessions[1]);
    assert.equal(ok.status, 200);
    assert.match(ok.headers.get("cache-control"), /no-store/);
    assert.equal((await http.act("Frio", sessions[1], "start")).status, 403);
    assert.equal((await http.act("Frio", sessions[0], "hackear")).status, 404);
  });

  test(`${name}: dos toques simultáneos con el mismo actionId roban una sola carta`, async () => {
    const sessions = await http.create("Doble", 2);
    await http.act("Doble", sessions[0], "start");
    for (const session of sessions) for (const index of [0, 1]) await http.act("Doble", session, "reveal", { index });
    const { payload } = await http.read("Doble", sessions[0]);
    const current = sessions.find((session) => session.id === payload.turnId);
    const replies = await Promise.all([1, 2].map(() => http.act("Doble", current, "draw", { actionId: "x" })));
    assert.deepEqual(replies.map((reply) => reply.status), [200, 200]);
    assert.equal(replies[0].payload.drawn, replies[1].payload.drawn);
    assert.equal((await http.read("Doble", current)).payload.deckCount, payload.deckCount - 1);
  });

  test(`${name}: partida completa a 50 puntos sin filtrar ninguna carta tapada`, async () => {
    const sessions = await http.create("Partida", 3);
    const limited = await http.act("Partida", sessions[0], "limit", { limit: 50 });
    assert.equal(limited.payload.limit, 50);
    let { payload } = await http.act("Partida", sessions[0], "start");
    let guard = 0;
    while (payload.phase !== "ended") {
      guard += 1;
      assert.ok(guard < 3000, "la partida no termina");
      if (payload.phase === "reveal") {
        for (const session of sessions) for (const index of [2, 3]) {
          const reply = await http.act("Partida", session, "reveal", { index });
          assert.equal(reply.status, 200);
          assertPrivate(reply.payload, session.id);
        }
      } else if (payload.phase === "play") {
        const session = sessions.find((item) => item.id === payload.turnId);
        const other = sessions.find((item) => item.id !== payload.turnId);
        const drawn = await http.act("Partida", session, "draw");
        assert.equal(typeof drawn.payload.drawn, "number");
        const spied = await http.read("Partida", other);
        assert.equal(spied.payload.someoneHolds, true);
        assertPrivate(spied.payload, other.id);
        const cells = drawn.payload.players.find((player) => player.isSelf).cells;
        const reply = await http.act("Partida", session, "discard", { index: cells.findIndex((cell) => cell && !cell.up) });
        assert.equal(reply.status, 200);
      } else {
        assert.equal((await http.act("Partida", sessions[1], "next-round", { baseRound: payload.round })).status, 403);
        await http.act("Partida", sessions[0], "next-round", { baseRound: payload.round });
      }
      payload = (await http.read("Partida", sessions[0])).payload;
      assertPrivate(payload, sessions[0].id);
    }
    assert.ok(payload.winners.length >= 1);
    const best = Math.min(...payload.players.map((player) => player.total));
    payload.players.forEach((player) => assert.equal(payload.winners.includes(player.id), player.total === best));
  });

  test(`${name}: volver con el mismo nombre recupera cartas e invalida la sesión vieja`, async () => {
    const sessions = await http.create("Vuelta", 2);
    await http.act("Vuelta", sessions[0], "start");
    await http.act("Vuelta", sessions[1], "reveal", { index: 5 });
    const back = await http.api("POST", `${http.base}/Vuelta/join`, { playerName: "p2" });
    assert.equal(back.status, 200);
    assert.equal(back.payload.players[1].cells[5].up, true);
    assert.equal((await http.read("Vuelta", sessions[1])).status, 401);
    await http.act("Vuelta", back.payload.player, "leave");
    await http.act("Vuelta", sessions[0], "leave");
    assert.equal((await http.read("Vuelta", sessions[0])).status, 404);
  });
}

test("worker: sondear la sala sin novedades no escribe en D1", async () => {
  const http = client(backends.worker);
  const sessions = await http.create("Quieta", 2);
  const before = d1.stats.writes;
  for (let count = 0; count < 5; count += 1) await http.read("Quieta", sessions[1]);
  assert.equal(d1.stats.writes, before);
  assert.ok(d1.rows.has("belowzero:quieta"));
});
