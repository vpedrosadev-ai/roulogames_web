// Pruebas de integración de Cuenta Atrás contra el servidor Node real (server.js).
// Verifican el cableado de rutas, la autenticación por token, que los roles ajenos
// no viajan por la red y una partida completa de principio a fin.
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
// Distinto del de los otros *-api.test.js: node --test ejecuta los archivos en paralelo.
const PORT = 3097;
const BASE = `http://127.0.0.1:${PORT}`;

let serverProcess = null;

before(async () => {
  serverProcess = spawn(process.execPath, [path.join(root, "server.js")], {
    env: { ...process.env, PORT: String(PORT) },
    stdio: ["ignore", "pipe", "pipe"]
  });
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      await fetch(`${BASE}/api/countdown/rooms`);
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

let roomCounter = 0;

async function api(method, url, body) {
  const response = await fetch(`${BASE}${url}`, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined
  });
  const text = await response.text();
  return { status: response.status, headers: response.headers, text, payload: JSON.parse(text) };
}

async function createRoom(count) {
  roomCounter += 1;
  const roomName = `CD${roomCounter}`;
  const created = await api("POST", "/api/countdown/rooms", { roomName, playerName: "P1" });
  assert.equal(created.status, 201);
  const sessions = [created.payload.player];
  for (let index = 2; index <= count; index += 1) {
    const joined = await api("POST", `/api/countdown/rooms/${roomName}/join`, { playerName: `P${index}` });
    assert.equal(joined.status, 201);
    sessions.push(joined.payload.player);
  }
  return { roomName, sessions };
}

function act(roomName, session, action, body = {}) {
  return api("POST", `/api/countdown/rooms/${roomName}/${action}`, { playerId: session.id, token: session.token, ...body });
}

function read(roomName, session) {
  return api("GET", `/api/countdown/rooms/${roomName}?playerId=${session.id}&token=${session.token}`);
}

test("sin sesión válida no se devuelve la sala, y la respuesta no se cachea", async () => {
  const { roomName, sessions } = await createRoom(6);
  assert.equal((await api("GET", `/api/countdown/rooms/${roomName}`)).status, 401);
  assert.equal((await api("GET", `/api/countdown/rooms/${roomName}?playerId=${sessions[1].id}&token=malo`)).status, 401);
  const ok = await read(roomName, sessions[1]);
  assert.equal(ok.status, 200);
  assert.match(ok.headers.get("cache-control"), /no-store/);
  const listed = await api("GET", "/api/countdown/rooms");
  assert.ok(listed.payload.rooms.some((room) => room.roomName === roomName));
});

test("solo el anfitrión empieza y con 6 o más", async () => {
  const small = await createRoom(5);
  assert.equal((await act(small.roomName, small.sessions[0], "start")).status, 409);
  const { roomName, sessions } = await createRoom(6);
  assert.equal((await act(roomName, sessions[1], "start")).status, 403);
  const started = await act(roomName, sessions[0], "start");
  assert.equal(started.status, 200);
  assert.equal(started.payload.phase, "intermission");
  // La sala ya no aparece en el directorio ni admite jugadores nuevos.
  assert.equal((await api("POST", `/api/countdown/rooms/${roomName}/join`, { playerName: "Tarde" })).status, 409);
});

test("los roles ajenos no viajan por la red hasta que se comparten", async () => {
  const { roomName, sessions } = await createRoom(8);
  await act(roomName, sessions[0], "start");
  await act(roomName, sessions[0], "next", { basePhase: "intermission" });
  const views = await Promise.all(sessions.map((session) => read(roomName, session)));
  const roles = new Map(views.map((view) => [view.payload.me.id, view.payload.me.role]));
  views.forEach((view) => {
    view.payload.players.filter((player) => !player.isSelf).forEach((player) => assert.equal(player.known, null));
    // En el JSON crudo solo aparece un bloque "known" con datos: el propio.
    assert.equal(view.text.split('"known":{').length - 1, 1);
  });

  // Dos jugadores de la misma sala comparten carta.
  const me = views[0].payload.me;
  const mateIndex = views.findIndex((view) => view.payload.me.id !== me.id && view.payload.me.room === me.room);
  const mate = sessions[mateIndex];
  const asked = await act(roomName, sessions[0], "share-request", { targetId: mate.id, kind: "card" });
  assert.equal(asked.status, 200);
  const incoming = (await read(roomName, mate)).payload.me.incoming;
  assert.equal(incoming.length, 1);
  await act(roomName, mate, "share-respond", { shareId: incoming[0].id, accept: true });
  const after = (await read(roomName, sessions[0])).payload.players.find((player) => player.id === mate.id);
  assert.equal(after.known.role, roles.get(mate.id));
});

test("partida completa de 3 rondas hasta la revelación", async () => {
  const { roomName, sessions } = await createRoom(6);
  const host = sessions[0];
  await act(roomName, host, "start");
  const byId = new Map(sessions.map((session) => [session.id, session]));
  for (let round = 1; round <= 3; round += 1) {
    const started = await act(roomName, host, "next", { basePhase: "intermission", baseRound: round - 1 });
    assert.equal(started.payload.phase, "round");
    assert.equal(started.payload.round, round);
    // El líder de la sala A elige un rehén.
    const leaderA = byId.get(started.payload.leaders.A);
    const leaderView = (await read(roomName, leaderA)).payload;
    const target = leaderView.players.find((player) => player.room === "A" && !player.isSelf);
    assert.equal((await act(roomName, leaderA, "hostages", { hostageIds: [target.id] })).status, 200);
    const ended = await act(roomName, host, "next", { basePhase: "round", baseRound: round });
    assert.equal(ended.status, 200);
    assert.equal(ended.payload.lastExchange.round, round);
    assert.deepEqual(ended.payload.lastExchange.fromA, [target.id]);
    assert.equal(ended.payload.players.find((player) => player.id === target.id).room, "B");
  }
  const final = (await read(roomName, sessions[3])).payload;
  assert.equal(final.phase, "ended");
  assert.ok(["red", "blue"].includes(final.result.winner));
  final.players.forEach((player) => assert.ok(player.known.role));
  // Revancha: vuelve al lobby con los mismos jugadores.
  const restarted = await act(roomName, host, "restart");
  assert.equal(restarted.payload.phase, "lobby");
  assert.equal(restarted.payload.players.length, 6);
});

test("sala de prueba con bots: ver como bot y aceptación automática", async () => {
  roomCounter += 1;
  const roomName = `CDT${roomCounter}`;
  const created = await api("POST", "/api/countdown/rooms", { roomName, playerName: "Yo", testMode: true, botCount: 6 });
  assert.equal(created.status, 201);
  const host = created.payload.player;
  assert.equal(created.payload.players.length, 7);
  assert.equal(created.payload.viewAs.length, 7);
  await act(roomName, host, "start");
  const round = (await act(roomName, host, "next")).payload;
  const bot = round.players.find((player) => player.isBot && player.room === round.me.room);
  await act(roomName, host, "share-request", { targetId: bot.id, kind: "card" });
  // La siguiente lectura hace que el bot acepte.
  const seen = (await read(roomName, host)).payload.players.find((player) => player.id === bot.id);
  assert.ok(seen.known?.role);
  const asBot = await api("GET", `/api/countdown/rooms/${roomName}?playerId=${host.id}&token=${host.token}&asPlayerId=${bot.id}`);
  assert.equal(asBot.payload.me.id, bot.id);
  assert.equal(asBot.payload.player.id, host.id);
});
