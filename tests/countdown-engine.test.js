// Pruebas del motor de Cuenta Atrás (funciones puras, sin servidor).
import test from "node:test";
import assert from "node:assert/strict";
import {
  COUNTDOWN_DURATIONS,
  COUNTDOWN_INTERMISSION_MS,
  advanceCountdownTimedPhases,
  assignCountdownRoles,
  chooseCountdownHostages,
  countdownHostagesFor,
  countdownMembers,
  countdownRoomResponse,
  createCountdownRoom,
  joinCountdownRoom,
  leaveCountdownRoom,
  nextCountdownPhase,
  placeCountdownGamble,
  requestCountdownShare,
  resolveCountdownActor,
  respondCountdownShare,
  restartCountdownGame,
  startCountdownGame,
  voteCountdownLeader
} from "../countdown-engine.js";

const T0 = 1_000_000;

function makeRoom(count, extra = {}) {
  const room = createCountdownRoom({ roomName: "Sala", playerName: "P1", ...extra }, T0);
  for (let index = 2; index <= count; index += 1) joinCountdownRoom(room, { name: `P${index}` }, T0);
  return room;
}

function startedRoom(count) {
  const room = makeRoom(count);
  startCountdownGame(room, room.players[0], {}, T0);
  return room;
}

function host(room) {
  return room.players.find((player) => player.id === room.hostId);
}

test("reparto de roles equilibrado: un Presidente, una Bomba y Apostador solo si es impar", () => {
  for (let count = 6; count <= 20; count += 1) {
    const players = Array.from({ length: count }, (_, index) => ({ id: String(index) }));
    assignCountdownRoles(players);
    const roles = players.map((player) => player.role);
    assert.equal(roles.filter((role) => role === "president").length, 1);
    assert.equal(roles.filter((role) => role === "bomber").length, 1);
    assert.equal(roles.filter((role) => role === "gambler").length, count % 2);
    const blue = players.filter((player) => player.team === "blue").length;
    const red = players.filter((player) => player.team === "red").length;
    assert.equal(blue, red);
    assert.equal(blue + red + (count % 2), count);
  }
});

test("rehenes por ronda según el tamaño", () => {
  assert.deepEqual(countdownHostagesFor(6), [1, 1, 1]);
  assert.deepEqual(countdownHostagesFor(10), [1, 1, 1]);
  assert.deepEqual(countdownHostagesFor(11), [2, 1, 1]);
  assert.deepEqual(countdownHostagesFor(16), [3, 2, 1]);
});

test("no se puede empezar con menos de 6 ni si no eres anfitrión", () => {
  const small = makeRoom(5);
  assert.throws(() => startCountdownGame(small, small.players[0], {}, T0), /al menos 6/);
  const room = makeRoom(6);
  assert.throws(() => startCountdownGame(room, room.players[1], {}, T0), /anfitrión/);
});

test("al empezar: salas repartidas, un líder por sala y pausa inicial", () => {
  const room = startedRoom(7);
  assert.equal(room.phase, "intermission");
  assert.equal(countdownMembers(room, "A").length, 4);
  assert.equal(countdownMembers(room, "B").length, 3);
  assert.equal(room.players.find((player) => player.id === room.leaders.A).room, "A");
  assert.equal(room.players.find((player) => player.id === room.leaders.B).room, "B");
  assert.throws(() => joinCountdownRoom(room, { name: "Tarde" }, T0), /ya ha empezado/);
});

test("privacidad: nadie ve roles ajenos antes de compartir ni del final", () => {
  const room = startedRoom(8);
  room.players.forEach((viewer) => {
    const response = countdownRoomResponse(room, viewer, viewer, T0);
    const json = JSON.stringify(response);
    assert.equal(response.me.role, viewer.role);
    response.players.forEach((player) => {
      if (player.isSelf) assert.equal(player.known.role, viewer.role);
      else assert.equal(player.known, null);
    });
    // Ningún token ajeno viaja en la respuesta.
    room.players.filter((other) => other.id !== viewer.id).forEach((other) => {
      assert.equal(json.includes(other.token), false);
    });
  });
  assert.throws(() => countdownRoomResponse(room, null), /Sesión/);
});

test("compartir es mutuo, solo en la misma sala y respeta color frente a carta", () => {
  const room = startedRoom(8);
  nextCountdownPhase(room, host(room), {}, T0);
  assert.equal(room.phase, "round");
  const [a1, a2] = countdownMembers(room, "A");
  const b1 = countdownMembers(room, "B")[0];
  assert.throws(() => requestCountdownShare(room, a1, { targetId: b1.id, kind: "card" }, T0), /tu sala/);

  const color = requestCountdownShare(room, a1, { targetId: a2.id, kind: "color" }, T0);
  respondCountdownShare(room, a2, { shareId: color.id, accept: true }, T0);
  let view = countdownRoomResponse(room, a1, a1, T0).players.find((player) => player.id === a2.id);
  assert.deepEqual(view.known, { team: a2.team, role: "" });
  view = countdownRoomResponse(room, a2, a2, T0).players.find((player) => player.id === a1.id);
  assert.deepEqual(view.known, { team: a1.team, role: "" });

  const card = requestCountdownShare(room, a2, { targetId: a1.id, kind: "card" }, T0);
  assert.throws(() => respondCountdownShare(room, b1, { shareId: card.id, accept: true }, T0), /no encontrada/);
  respondCountdownShare(room, a1, { shareId: card.id, accept: true }, T0);
  view = countdownRoomResponse(room, a2, a2, T0).players.find((player) => player.id === a1.id);
  assert.deepEqual(view.known, { team: a1.team, role: a1.role });

  // Un tercero no se entera de nada.
  const outsider = countdownMembers(room, "A")[2];
  const outsiderView = countdownRoomResponse(room, outsider, outsider, T0).players.find((player) => player.id === a1.id);
  assert.equal(outsiderView.known, null);

  // Rechazar no revela nada.
  const rejected = requestCountdownShare(room, outsider, { targetId: a1.id, kind: "card" }, T0);
  respondCountdownShare(room, a1, { shareId: rejected.id, accept: false }, T0);
  assert.equal(countdownRoomResponse(room, outsider, outsider, T0).players.find((player) => player.id === a1.id).known, null);
});

test("cambio de líder por mayoría estricta de la sala", () => {
  const room = startedRoom(8);
  nextCountdownPhase(room, host(room), {}, T0);
  const members = countdownMembers(room, "A");
  const candidate = members.find((player) => player.id !== room.leaders.A);
  // 4 en la sala: hacen falta 3 votos.
  voteCountdownLeader(room, members[0], candidate.id, T0);
  voteCountdownLeader(room, members[1], candidate.id, T0);
  assert.notEqual(room.leaders.A, candidate.id);
  voteCountdownLeader(room, members[2], candidate.id, T0);
  assert.equal(room.leaders.A, candidate.id);
  const other = countdownMembers(room, "B")[0];
  assert.throws(() => voteCountdownLeader(room, members[0], other.id, T0), /tu sala/);
});

test("solo el líder elige rehenes, de su sala, sin incluirse y sin pasarse del cupo", () => {
  const room = startedRoom(8);
  nextCountdownPhase(room, host(room), {}, T0);
  const leader = room.players.find((player) => player.id === room.leaders.A);
  const others = countdownMembers(room, "A").filter((player) => player.id !== leader.id);
  assert.throws(() => chooseCountdownHostages(room, others[0], [others[1].id], T0), /líder/);
  assert.throws(() => chooseCountdownHostages(room, leader, [leader.id], T0), /sí mismo/);
  assert.throws(() => chooseCountdownHostages(room, leader, [others[0].id, others[1].id], T0), /1 rehenes/);
  assert.throws(() => chooseCountdownHostages(room, leader, [countdownMembers(room, "B")[0].id], T0), /tu sala/);
  chooseCountdownHostages(room, leader, [others[0].id], T0);
  assert.deepEqual(room.hostages.A, [others[0].id]);
});

test("fin de ronda por tiempo: rellena rehenes, intercambia y mantiene tamaños", () => {
  const room = startedRoom(9);
  nextCountdownPhase(room, host(room), {}, T0);
  const sizeA = countdownMembers(room, "A").length;
  const leaderA = room.players.find((player) => player.id === room.leaders.A);
  const chosen = countdownMembers(room, "A").find((player) => player.id !== leaderA.id);
  chooseCountdownHostages(room, leaderA, [chosen.id], T0);
  const endsAt = room.phaseEndsAt;
  assert.equal(endsAt - T0, COUNTDOWN_DURATIONS.normal[0] * 1000);
  assert.equal(advanceCountdownTimedPhases(room, endsAt - 1), false);
  assert.equal(advanceCountdownTimedPhases(room, endsAt), true);
  assert.equal(room.phase, "intermission");
  assert.equal(chosen.room, "B");
  assert.equal(countdownMembers(room, "A").length, sizeA);
  const exchange = room.exchanges[0];
  assert.deepEqual(exchange.fromA, [chosen.id]);
  assert.equal(exchange.fromB.length, 1);
  assert.notEqual(exchange.fromB[0], room.leaders.B);
  // Los líderes no se mueven.
  assert.equal(leaderA.room, "A");
  // La pausa también vence sola.
  advanceCountdownTimedPhases(room, endsAt + COUNTDOWN_INTERMISSION_MS);
  assert.equal(room.phase, "round");
  assert.equal(room.round, 2);
});

test("partida completa: gana el Rojo si Presidente y Bomba acaban juntos", () => {
  const room = startedRoom(8);
  const president = room.players.find((player) => player.role === "president");
  const bomber = room.players.find((player) => player.role === "bomber");
  // Se fuerza la situación final para comprobar solo la condición de victoria.
  for (let round = 1; round <= 3; round += 1) {
    nextCountdownPhase(room, host(room), { basePhase: "intermission" }, T0);
    if (round === 3) {
      president.room = "A";
      bomber.room = "A";
      room.leaders.A = president.id;
      room.leaders.B = countdownMembers(room, "B")[0].id;
      const keep = new Set([president.id, bomber.id]);
      room.hostages.A = countdownMembers(room, "A").filter((player) => !keep.has(player.id)).slice(0, 1).map((player) => player.id);
    }
    nextCountdownPhase(room, host(room), { basePhase: "round" }, T0);
  }
  assert.equal(room.phase, "ended");
  assert.equal(room.result.winner, "red");
  // Al terminar todos ven todos los roles.
  const view = countdownRoomResponse(room, room.players[1], room.players[1], T0);
  view.players.forEach((player) => assert.ok(player.known.role));
});

test("Apostador: fase de apuesta y acierto", () => {
  const room = startedRoom(7);
  for (let round = 1; round <= 3; round += 1) {
    nextCountdownPhase(room, host(room), {}, T0);
    nextCountdownPhase(room, host(room), {}, T0);
  }
  assert.equal(room.phase, "gamble");
  const gambler = room.players.find((player) => player.role === "gambler");
  const other = room.players.find((player) => player.role !== "gambler");
  assert.throws(() => placeCountdownGamble(room, other, "red", T0), /Apostador/);
  const president = room.players.find((player) => player.role === "president");
  const bomber = room.players.find((player) => player.role === "bomber");
  const expected = president.room === bomber.room ? "red" : "blue";
  placeCountdownGamble(room, gambler, expected, T0);
  assert.equal(room.phase, "ended");
  assert.equal(room.result.gamblerWon, true);
});

test("avance con basePhase obsoleta no hace nada (doble clic)", () => {
  const room = startedRoom(6);
  assert.equal(nextCountdownPhase(room, host(room), { basePhase: "intermission", baseRound: 0 }, T0).advanced, true);
  assert.equal(nextCountdownPhase(room, host(room), { basePhase: "intermission", baseRound: 0 }, T0).advanced, false);
  assert.equal(room.phase, "round");
  assert.equal(room.round, 1);
});

test("modo prueba: bots, actuar como bot y aceptación automática", () => {
  const room = createCountdownRoom({ roomName: "Prueba", playerName: "Yo", testMode: true, botCount: 7 }, T0);
  assert.equal(room.players.length, 8);
  assert.throws(() => joinCountdownRoom(room, { name: "Otro" }, T0), /prueba/);
  const me = room.players[0];
  startCountdownGame(room, me, {}, T0);
  nextCountdownPhase(room, me, {}, T0);
  const bot = countdownMembers(room, me.room).find((player) => player.isBot);
  assert.equal(resolveCountdownActor(room, me, bot.id), bot);
  const share = requestCountdownShare(room, me, { targetId: bot.id, kind: "card" }, T0);
  assert.equal(advanceCountdownTimedPhases(room, T0 + 1), true);
  assert.equal(room.shares.find((item) => item.id === share.id).status, "accepted");
  const response = countdownRoomResponse(room, bot, me, T0);
  assert.equal(response.me.id, bot.id);
  assert.equal(response.player.id, me.id);
  assert.equal(response.viewAs.length, 8);
});

test("actuar como otro fuera del modo prueba está prohibido", () => {
  const room = startedRoom(6);
  assert.throws(() => resolveCountdownActor(room, room.players[0], room.players[1].id), /nombre de otro/);
});

test("salir en partida conserva la carta; reiniciar vuelve al lobby", () => {
  const room = startedRoom(6);
  const leaving = room.players[2];
  const role = leaving.role;
  leaveCountdownRoom(room, leaving, T0);
  assert.equal(room.players.length, 6);
  assert.equal(leaving.role, role);
  const back = joinCountdownRoom(room, { name: leaving.name }, T0);
  assert.equal(back.player.id, leaving.id);
  assert.equal(back.created, false);
  restartCountdownGame(room, room.players[0], T0);
  assert.equal(room.phase, "lobby");
  assert.equal(room.players[0].role, undefined);
});
