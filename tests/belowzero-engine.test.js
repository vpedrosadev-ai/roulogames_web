// Reglas de Bajo Cero como funciones puras: sin servidor, con cartas puestas a mano.
import test from "node:test";
import assert from "node:assert/strict";
import {
  BELOWZERO_SKIP_MS,
  BelowZeroGameError,
  advanceBelowZeroBots,
  applyBelowZeroAction,
  belowZeroRoomResponse,
  buildBelowZeroDeck,
  createBelowZeroRoom,
  discardBelowZeroCard,
  drawBelowZeroCard,
  joinBelowZeroRoom,
  leaveBelowZeroRoom,
  nextBelowZeroRound,
  placeBelowZeroCard,
  playBelowZeroBotTurn,
  readBelowZeroRoom,
  restartBelowZeroGame,
  revealBelowZeroCard,
  skipBelowZeroPlayer,
  startBelowZeroGame
} from "../belowzero-engine.js";

const T0 = 1_000_000;

function newRoom(count, options = {}) {
  const room = createBelowZeroRoom({ roomName: "Hielo", playerName: "P1", ...options }, T0);
  for (let index = 2; index <= count; index += 1) joinBelowZeroRoom(room, { name: `P${index}` }, T0);
  return room;
}

// Monta una ronda en juego. Cada valor es la carta; "t5" es un 5 tapado y null un hueco.
function playing(grids, { discard = [5], deck = [1, 1, 1, 1, 1, 1], turn = 0 } = {}) {
  const room = newRoom(grids.length);
  startBelowZeroGame(room, room.players[0], T0);
  room.players.forEach((player, index) => {
    player.cells = grids[index].map((card) => {
      if (card === null) return null;
      return typeof card === "string" ? { v: Number(card.slice(1)), up: false } : { v: card, up: true };
    });
  });
  Object.assign(room, { phase: "play", turnId: room.players[turn].id, discard: [...discard], deck: [...deck], turnAt: T0 });
  return room;
}

const hidden = (value) => Array(12).fill(`t${value}`);

function countCards(room) {
  const grids = room.players.flatMap((player) => (player.cells || []).filter(Boolean).map((cell) => cell.v));
  return [...room.deck, ...room.discard, ...grids, ...(room.drawn === null ? [] : [room.drawn])];
}

test("el mazo tiene 150 cartas con las copias correctas", () => {
  const deck = buildBelowZeroDeck();
  assert.equal(deck.length, 150);
  const copies = (value) => deck.filter((card) => card === value).length;
  assert.equal(copies(-2), 5);
  assert.equal(copies(0), 15);
  [-1, 1, 6, 12].forEach((value) => assert.equal(copies(value), 10));
});

test("reparte 12 tapadas y empieza cuando todos destapan dos, por la suma más alta", () => {
  const room = newRoom(3);
  startBelowZeroGame(room, room.players[0], T0);
  const values = [[1, 2], [9, 8], [3, 4]];
  room.players.forEach((player, index) => {
    assert.equal(player.cells.length, 12);
    player.cells[0].v = values[index][0];
    player.cells[1].v = values[index][1];
    revealBelowZeroCard(room, player, 0, T0);
    assert.throws(() => revealBelowZeroCard(room, player, 0, T0), BelowZeroGameError);
    revealBelowZeroCard(room, player, 1, T0);
  });
  assert.equal(room.phase, "play");
  assert.equal(room.turnId, room.players[1].id);
});

test("coger el descarte lo cambia por una carta propia y pasa el turno", () => {
  const room = playing([hidden(7), hidden(3)], { discard: [9, 2] });
  const [first, second] = room.players;
  placeBelowZeroCard(room, first, { source: "discard", index: 4 }, T0);
  assert.deepEqual(first.cells[4], { v: 2, up: true });
  assert.deepEqual(room.discard, [9, 7]);
  assert.equal(room.turnId, second.id);
  assert.throws(() => drawBelowZeroCard(room, first, T0), /No es tu turno/);
});

test("tras robar no se puede coger el descarte ni robar otra vez", () => {
  const room = playing([hidden(7), hidden(3)], { deck: [4, 6] });
  const [first] = room.players;
  assert.throws(() => discardBelowZeroCard(room, first, 0, T0), /Primero roba/);
  drawBelowZeroCard(room, first, T0);
  assert.equal(room.drawn, 6);
  assert.throws(() => drawBelowZeroCard(room, first, T0), /Ya has robado/);
  assert.throws(() => placeBelowZeroCard(room, first, { source: "discard", index: 0 }, T0), /Ya has robado/);
  discardBelowZeroCard(room, first, 3, T0);
  assert.equal(room.discard.at(-1), 6);
  assert.equal(first.cells[3].up, true);
});

test("tres iguales en una columna se retiran, encima de la carta cambiada", () => {
  const grid = hidden(7);
  grid[1] = 3;
  grid[5] = 3;
  const room = playing([grid, hidden(4)], { discard: [8, 3] });
  const [first] = room.players;
  placeBelowZeroCard(room, first, { source: "discard", index: 9 }, T0);
  assert.deepEqual([first.cells[1], first.cells[5], first.cells[9]], [null, null, null]);
  assert.deepEqual(room.discard, [8, 7, 3, 3, 3]);
  assert.equal(room.lastEvent.cleared, 1);
});

test("tres iguales en una fila, o con una tapada, no se retiran", () => {
  const grid = hidden(6);
  grid[0] = 3;
  grid[1] = 3;
  grid[7] = 3;
  const room = playing([grid, hidden(4)], { discard: [3] });
  room.players[0].cells[11].v = 3;
  placeBelowZeroCard(room, room.players[0], { source: "discard", index: 3 }, T0);
  assert.equal(room.players[0].cells.filter((cell) => cell === null).length, 0);
});

test("al cerrar, cada rival juega un último turno y luego se puntúa", () => {
  const almost = [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, "t1"];
  const room = playing([hidden(2), almost, hidden(3)], { discard: [5], deck: [9, 9, 9, 9], turn: 1 });
  const [first, closer, third] = room.players;
  drawBelowZeroCard(room, closer, T0);
  discardBelowZeroCard(room, closer, 11, T0);
  assert.equal(room.closerId, closer.id);
  assert.equal(room.turnId, third.id);
  drawBelowZeroCard(room, third, T0);
  discardBelowZeroCard(room, third, 0, T0);
  assert.equal(room.turnId, first.id);
  drawBelowZeroCard(room, first, T0);
  discardBelowZeroCard(room, first, 0, T0);
  assert.equal(room.phase, "round-end");
  // Al destapar todo, las columnas iguales de los rivales también se retiran.
  assert.equal(room.history[0].scores[first.id], 0);
  assert.equal(room.history[0].scores[third.id], 0);
  // Cerró con 4 y no era la más baja: dobla.
  assert.equal(room.history[0].scores[closer.id], 8);
  assert.equal(room.history[0].doubled, true);
});

function closeWith(closerGrid, rivalGrid, limit = 100) {
  const room = playing([closerGrid, rivalGrid], { discard: [0], deck: [12, 12, 12] });
  room.limit = limit;
  const [closer, rival] = room.players;
  drawBelowZeroCard(room, closer, T0);
  discardBelowZeroCard(room, closer, closer.cells.findIndex((cell) => cell && !cell.up), T0);
  drawBelowZeroCard(room, rival, T0);
  discardBelowZeroCard(room, rival, rival.cells.findIndex((cell) => cell && !cell.up), T0);
  return { room, closer, rival, entry: room.history[0] };
}

const only = (...cards) => [...cards, ...Array(12 - cards.length).fill(null)];

test("quien cierra dobla también en empate, pero no si gana en solitario ni con negativos", () => {
  const tie = closeWith(only(4, "t3"), only(6, "t1"));
  assert.equal(tie.entry.scores[tie.closer.id], 14);
  assert.equal(tie.entry.scores[tie.rival.id], 7);
  const alone = closeWith(only(4, "t2"), only(6, "t1"));
  assert.equal(alone.entry.doubled, false);
  assert.equal(alone.entry.scores[alone.closer.id], 6);
  const negative = closeWith(only(-1, "t0"), only(-2, "t-1"));
  assert.equal(negative.entry.scores[negative.closer.id], -1);
  const zero = closeWith(only(-1, "t1"), only(-2, "t0"));
  assert.equal(zero.entry.scores[zero.closer.id], 0);
});

test("al llegar al límite la partida termina y gana el total más bajo", () => {
  const { room, closer, rival } = closeWith(only(4, "t2"), only(12, "t11"), 20);
  assert.equal(room.gameOver, true);
  assert.equal(room.phase, "round-end");
  nextBelowZeroRound(room, closer, 1, T0);
  assert.equal(room.phase, "ended");
  assert.deepEqual(belowZeroRoomResponse(room, rival, T0).winners, [closer.id]);
  restartBelowZeroGame(room, closer, { again: true }, T0);
  assert.equal(room.phase, "reveal");
  assert.ok(room.players.every((player) => player.total === 0));
});

test("abre la ronda siguiente quien cerró y un doble toque no reparte dos veces", () => {
  const { room, closer, rival } = closeWith(only(9, "t9"), only(1, "t1"));
  assert.throws(() => nextBelowZeroRound(room, rival, 1, T0), /anfitrión/);
  assert.equal(nextBelowZeroRound(room, closer, 1, T0).advanced, true);
  assert.equal(nextBelowZeroRound(room, closer, 1, T0).advanced, false);
  assert.equal(room.round, 2);
  room.players.forEach((player) => {
    revealBelowZeroCard(room, player, 0, T0);
    revealBelowZeroCard(room, player, 1, T0);
  });
  assert.equal(room.turnId, closer.id);
});

test("con el mazo agotado se baraja el descarte menos la carta de arriba", () => {
  const room = playing([hidden(7), hidden(3)], { discard: [1, 2, 3, 9], deck: [] });
  drawBelowZeroCard(room, room.players[0], T0);
  assert.deepEqual(room.discard, [9]);
  assert.equal(room.deck.length, 2);
  assert.ok([1, 2, 3].includes(room.drawn));
});

test("ninguna respuesta filtra cartas tapadas, el mazo ni la carta robada", () => {
  const room = playing([hidden(7), hidden(3)], { deck: [11, 12] });
  const [first, second] = room.players;
  drawBelowZeroCard(room, first, T0);
  const mine = belowZeroRoomResponse(room, first, T0);
  const theirs = belowZeroRoomResponse(room, second, T0);
  assert.equal(mine.drawn, 12);
  assert.equal(theirs.drawn, null);
  assert.equal(theirs.someoneHolds, true);
  [mine, theirs].forEach((payload) => {
    assert.equal("deck" in payload || "discard" in payload, false);
    payload.players.forEach((player) => {
      assert.equal("token" in player, false);
      player.cells.forEach((cell) => assert.deepEqual(cell, { up: false }));
    });
  });
  assert.throws(() => belowZeroRoomResponse(room, null, T0), (error) => error.status === 401);
});

test("repetir una acción con el mismo actionId no juega dos veces", () => {
  const room = playing([hidden(7), hidden(3)], { deck: [4, 5, 6] });
  const [first] = room.players;
  const body = { playerId: first.id, token: first.token, actionId: "a1" };
  applyBelowZeroAction(room, "draw", body, T0);
  applyBelowZeroAction(room, "draw", body, T0);
  assert.equal(room.deck.length, 2);
  assert.equal(room.drawn, 6);
});

test("los índices que no son una carta propia se rechazan", () => {
  const grid = hidden(7);
  grid[2] = null;
  const room = playing([grid, hidden(3)]);
  [2, 12, -1, 1.5, "1", null, undefined, "__proto__"].forEach((index) => {
    assert.throws(() => placeBelowZeroCard(room, room.players[0], { source: "discard", index }, T0), BelowZeroGameError);
  });
  assert.deepEqual(room.discard, [5]);
});

test("solo se salta a quien lleva 60 segundos sin conexión", () => {
  const room = playing([hidden(7), hidden(3)], { deck: [4, 5, 6], turn: 1 });
  const [first, second] = room.players;
  drawBelowZeroCard(room, second, T0);
  const turn = room.turnNumber;
  const later = T0 + BELOWZERO_SKIP_MS;
  assert.throws(() => skipBelowZeroPlayer(room, first, turn, later - 1), /desconectado/);
  first.lastSeen = later;
  assert.equal(skipBelowZeroPlayer(room, first, turn, later).skipped, true);
  assert.equal(room.turnId, first.id);
  assert.equal(room.discard.at(-1), 6);
  assert.equal(skipBelowZeroPlayer(room, first, turn, later).skipped, false);
});

test("salta el anfitrión, o cualquiera si el desconectado es el anfitrión", () => {
  const later = T0 + BELOWZERO_SKIP_MS;
  const waiting = playing([hidden(7), hidden(3), hidden(4)], { turn: 1 });
  waiting.players[0].lastSeen = later;
  waiting.players[2].lastSeen = later;
  assert.throws(() => skipBelowZeroPlayer(waiting, waiting.players[2], waiting.turnNumber, later), (error) => error.status === 403);
  assert.equal(waiting.turnId, waiting.players[1].id);
  assert.equal(skipBelowZeroPlayer(waiting, waiting.players[0], waiting.turnNumber, later).skipped, true);

  const hostAway = playing([hidden(7), hidden(3)], { turn: 0 });
  hostAway.players[1].lastSeen = later;
  assert.equal(skipBelowZeroPlayer(hostAway, hostAway.players[1], hostAway.turnNumber, later).skipped, true);
  assert.equal(hostAway.turnId, hostAway.players[1].id);
});

test("quien se va no bloquea ni puntúa, y puede volver con su nombre", () => {
  const room = playing([hidden(7), hidden(3), hidden(4)], { turn: 0 });
  const [first, second, third] = room.players;
  leaveBelowZeroRoom(room, first, T0);
  assert.equal(room.turnId, second.id);
  assert.equal(room.hostId, second.id);
  placeBelowZeroCard(room, second, { source: "discard", index: 0 }, T0);
  assert.equal(room.turnId, third.id);
  placeBelowZeroCard(room, third, { source: "discard", index: 0 }, T0);
  assert.equal(room.turnId, second.id);
  const back = joinBelowZeroRoom(room, { name: "p1" }, T0);
  assert.equal(back.created, false);
  assert.equal(back.player.id, first.id);
  assert.equal(first.cells.length, 12);
  assert.throws(() => joinBelowZeroRoom(room, { name: "Nueva" }, T0), /ya ha empezado/);
});

test("si quien cierra se va en la última vuelta, la ronda se puntúa igual", () => {
  const room = playing([only(1, "t1"), only(5, "t5"), only(6, "t6")], { deck: [9, 9, 9, 9] });
  const [closer, second, third] = room.players;
  drawBelowZeroCard(room, closer, T0);
  discardBelowZeroCard(room, closer, 1, T0);
  leaveBelowZeroRoom(room, closer, T0);
  [second, third].forEach((player) => {
    drawBelowZeroCard(room, player, T0);
    discardBelowZeroCard(room, player, 1, T0);
  });
  assert.equal(room.phase, "round-end");
  assert.deepEqual(room.history[0].scores, { [second.id]: 10, [third.id]: 12 });
});

test("los bots juegan solos, un turno cada vez, cuando alguien lee la sala", () => {
  const room = newRoom(1, { testMode: true, botCount: 3 });
  const [host] = room.players;
  startBelowZeroGame(room, host, T0);
  revealBelowZeroCard(room, host, 0, T0);
  revealBelowZeroCard(room, host, 1, T0);
  assert.equal(room.phase, "play");
  room.turnId = room.players[1].id;
  assert.equal(readBelowZeroRoom(room, {}, T0).changed, false);
  assert.equal(advanceBelowZeroBots(room, T0 + 60_000), true);
  assert.equal(room.turnId, host.id);
});

test("1.000 partidas simuladas de 2 a 8 jugadores terminan y conservan las 150 cartas", () => {
  const full = buildBelowZeroDeck().sort((a, b) => a - b).join();
  for (let game = 0; game < 1000; game += 1) {
    const room = newRoom(2 + (game % 7), { limit: game % 2 ? 50 : 100 });
    const [host] = room.players;
    startBelowZeroGame(room, host, T0);
    let steps = 0;
    while (room.phase !== "ended") {
      steps += 1;
      assert.ok(steps < 20_000, "la partida no termina");
      if (room.phase === "reveal") {
        room.players.forEach((player) => {
          revealBelowZeroCard(room, player, 0, T0);
          revealBelowZeroCard(room, player, 6, T0);
        });
      } else if (room.phase === "play") {
        playBelowZeroBotTurn(room, room.players.find((player) => player.id === room.turnId), T0);
      } else {
        assert.equal(countCards(room).sort((a, b) => a - b).join(), full);
        nextBelowZeroRound(room, host, room.round, T0);
      }
    }
    room.players.forEach((player) => {
      assert.equal(player.total, room.history.reduce((sum, entry) => sum + entry.scores[player.id], 0));
    });
    assert.ok(Math.max(...room.players.map((player) => player.total)) >= room.limit);
  }
});
