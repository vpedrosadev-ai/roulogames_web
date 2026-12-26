// Bajo Cero: cada jugador tiene 12 cartas tapadas (4 columnas de 3) y quiere sumar lo
// menos posible. En su turno cambia una carta por la del mazo o la del descarte, o
// destapa una suya. Tres iguales en una columna se retiran. Cuando alguien destapa
// todo, el resto juega un último turno. La partida acaba al llegar al límite de puntos.
//
// Igual que countdown-engine.js, es agnóstico del runtime (Node y Cloudflare Workers):
// no toca red, disco ni base de datos. applyBelowZeroAction() y readBelowZeroRoom()
// despachan todo; los backends solo cargan, llaman y guardan.

export const BELOWZERO_MIN_PLAYERS = 2;
export const BELOWZERO_MAX_PLAYERS = 8;
export const BELOWZERO_COLUMNS = 4;
export const BELOWZERO_ROWS = 3;
export const BELOWZERO_CELLS = BELOWZERO_COLUMNS * BELOWZERO_ROWS;
export const BELOWZERO_INITIAL_REVEALS = 2;
export const BELOWZERO_LIMITS = [50, 100];
export const BELOWZERO_ROOM_RECONNECT_MS = 2 * 60 * 60 * 1000;
export const BELOWZERO_CONNECTED_MS = 30_000;
// El sondeo solo escribe lastSeen en almacenamiento cada tantos ms (ver worker.js).
export const BELOWZERO_HEARTBEAT_MS = 10_000;
// Tiempo sin conexión a partir del cual se puede saltar a un jugador.
export const BELOWZERO_SKIP_MS = 60_000;
export const BELOWZERO_RECENT_ACTION_LIMIT = 40;
// Modo prueba: el anfitrión juega contra bots desde un solo dispositivo.
export const BELOWZERO_MIN_BOTS = 1;
export const BELOWZERO_MAX_BOTS = BELOWZERO_MAX_PLAYERS - 1;
export const BELOWZERO_BOT_TURN_MS = 1400;

const BELOWZERO_BOT_NAMES = ["Bot Pingüino", "Bot Foca", "Bot Morsa", "Bot Reno", "Bot Zorro", "Bot Oso", "Bot Búho"];
// Media de una carta del mazo: lo que un bot supone que vale una carta tapada.
const BELOWZERO_HIDDEN_VALUE = 5;

export class BelowZeroGameError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = "BelowZeroGameError";
    this.status = status;
  }
}

// 150 cartas: cinco -2, quince 0 y diez de cada uno de los demás valores.
export function buildBelowZeroDeck() {
  const deck = [];
  for (let value = -2; value <= 12; value += 1) {
    const copies = value === -2 ? 5 : value === 0 ? 15 : 10;
    for (let copy = 0; copy < copies; copy += 1) deck.push(value);
  }
  return deck;
}

export function normalizeBelowZeroRoomKey(value) {
  return cleanBelowZeroText(value, 16).toLocaleLowerCase();
}

export function normalizeBelowZeroIdentity(value) {
  const name = cleanBelowZeroText(value?.playerName, 16);
  return name ? { name } : null;
}

export function normalizeBelowZeroLimit(value) {
  return BELOWZERO_LIMITS.includes(Number(value)) ? Number(value) : 100;
}

export function createBelowZeroRoom(value, now = Date.now()) {
  const key = normalizeBelowZeroRoomKey(value?.roomName);
  const roomName = cleanBelowZeroText(value?.roomName, 16);
  const identity = normalizeBelowZeroIdentity(value);
  if (!key || !roomName || !identity) return null;
  const testMode = Boolean(value?.testMode);
  const botCount = testMode ? clampBelowZeroInt(value?.botCount, BELOWZERO_MIN_BOTS, BELOWZERO_MAX_BOTS) : 0;
  const host = createBelowZeroPlayer(identity, 1, false, now);
  const bots = BELOWZERO_BOT_NAMES.slice(0, botCount).map((name, index) => createBelowZeroPlayer({ name }, index + 2, true, now));
  return {
    key,
    roomName,
    hostId: host.id,
    players: [host, ...bots],
    // Lo lee gameDirectoryEntry() para mostrar "3/8" en el listado de salas activas.
    maxPlayers: BELOWZERO_MAX_PLAYERS,
    testMode,
    limit: normalizeBelowZeroLimit(value?.limit),
    recentActions: [],
    ...emptyBelowZeroGame(),
    revision: 0,
    createdAt: now,
    updatedAt: now
  };
}

// Todo lo que pertenece a una partida concreta. restart vuelve a este estado.
function emptyBelowZeroGame() {
  return {
    // lobby → reveal → play → round-end → reveal → … → round-end → ended
    phase: "lobby",
    round: 0,
    // SECRETO: nunca sale en belowZeroRoomResponse(), solo cuántas cartas quedan.
    deck: [],
    // La última carta es la de arriba, la única visible.
    discard: [],
    turnId: "",
    turnNumber: 0,
    turnAt: 0,
    // Carta robada pendiente de colocar. Solo la ve quien la ha robado.
    drawn: null,
    closerId: "",
    // Quién cerró la ronda anterior: abre la siguiente.
    starterId: "",
    // Tras cerrar, los que aún tienen un último turno, en orden.
    finalQueue: [],
    // Una entrada por ronda: { round, closerId, doubled, scores: { jugadorId: puntos } }.
    history: [],
    gameOver: false,
    lastEvent: null
  };
}

export function joinBelowZeroRoom(room, identity, now = Date.now()) {
  const existing = room.players.find((player) => !player.isBot && player.name.toLocaleLowerCase() === identity.name.toLocaleLowerCase());
  if (existing) {
    // Reconexión por nombre: token nuevo, mismas cartas y mismos puntos.
    existing.token = randomBelowZeroToken();
    existing.lastSeen = now;
    existing.left = false;
    touchBelowZeroRevision(room, now);
    return { player: existing, created: false };
  }
  if (room.testMode) throw new BelowZeroGameError("Es una sala de prueba con bots: no admite más jugadores", 409);
  if (room.phase !== "lobby") throw new BelowZeroGameError("La partida ya ha empezado", 409);
  if (room.players.length >= BELOWZERO_MAX_PLAYERS) throw new BelowZeroGameError("La sala está llena", 409);
  const seatNumber = Math.max(0, ...room.players.map((player) => Number(player.seatNumber) || 0)) + 1;
  const player = createBelowZeroPlayer(identity, seatNumber, false, now);
  room.players.push(player);
  touchBelowZeroRevision(room, now);
  return { player, created: true };
}

export function authenticateBelowZeroPlayer(room, value) {
  const id = String(value?.playerId || "");
  const token = String(value?.token || "");
  if (!id || !token) return null;
  return room?.players.find((player) => !player.isBot && player.id === id && player.token === token) || null;
}

export function touchBelowZeroRoom(room, playerId, token, now = Date.now()) {
  const player = authenticateBelowZeroPlayer(room, { playerId, token });
  if (player) player.lastSeen = now;
  return player;
}

export function isBelowZeroHost(room, player) {
  return Boolean(player && player.id === room.hostId);
}

export function isBelowZeroHostConnected(room, now = Date.now()) {
  const host = room.players.find((player) => player.id === room.hostId);
  return Boolean(host && now - Number(host.lastSeen || room.createdAt) < BELOWZERO_ROOM_RECONNECT_MS);
}

export function isBelowZeroRoomJoinable(room) {
  return Array.isArray(room?.players) && room.phase === "lobby" && !room.testMode && room.players.length < BELOWZERO_MAX_PLAYERS;
}

function isAwayBelowZeroPlayer(player, now) {
  return !player.isBot && (Boolean(player.left) || now - Number(player.lastSeen || 0) >= BELOWZERO_SKIP_MS);
}

// Manda el anfitrión. Si lleva un rato desconectado puede hacerlo cualquiera: si no,
// un móvil sin batería dejaría la mesa bloqueada.
function canManageBelowZeroRoom(room, player, now) {
  if (isBelowZeroHost(room, player)) return true;
  const host = room.players.find((item) => item.id === room.hostId);
  return Boolean(player) && (!host || isAwayBelowZeroPlayer(host, now));
}

function requireBelowZeroManager(room, player, now) {
  if (!canManageBelowZeroRoom(room, player, now)) throw new BelowZeroGameError("Solo el anfitrión puede hacer esto", 403);
}

// --- Partida -------------------------------------------------------------

export function setBelowZeroLimit(room, player, limit, now = Date.now()) {
  if (!isBelowZeroHost(room, player)) throw new BelowZeroGameError("Solo el anfitrión puede hacer esto", 403);
  requireBelowZeroPhase(room, ["lobby"]);
  room.limit = normalizeBelowZeroLimit(limit);
  touchBelowZeroRevision(room, now);
}

export function startBelowZeroGame(room, player, now = Date.now(), randomInt = randomBelowZeroInt) {
  if (!isBelowZeroHost(room, player)) throw new BelowZeroGameError("Solo el anfitrión puede empezar", 403);
  if (room.phase !== "lobby") throw new BelowZeroGameError("La partida ya ha empezado", 409);
  if (room.players.length < BELOWZERO_MIN_PLAYERS) {
    throw new BelowZeroGameError(`Hacen falta al menos ${BELOWZERO_MIN_PLAYERS} jugadores`, 409);
  }
  Object.assign(room, emptyBelowZeroGame());
  room.players.forEach((item) => { item.total = 0; });
  dealBelowZeroRound(room, now, randomInt);
}

function dealBelowZeroRound(room, now, randomInt) {
  const deck = shuffleBelowZeroItems(buildBelowZeroDeck(), randomInt);
  room.round = Number(room.round || 0) + 1;
  // Quien se fue no recibe cartas: si vuelve a mitad de ronda, entra en la siguiente.
  room.players.forEach((player) => {
    player.cells = player.left ? [] : deck.splice(0, BELOWZERO_CELLS).map((v) => ({ v, up: false }));
  });
  room.discard = [deck.pop()];
  room.deck = deck;
  room.phase = "reveal";
  room.turnId = "";
  room.drawn = null;
  room.closerId = "";
  room.finalQueue = [];
  room.lastEvent = { type: "deal", round: room.round, at: now };
  room.players.filter((player) => player.isBot).forEach((bot) => autoRevealBelowZero(bot, randomInt));
  touchBelowZeroRevision(room, now);
}

export function revealBelowZeroCard(room, player, index, now = Date.now(), randomInt = randomBelowZeroInt) {
  requireBelowZeroPhase(room, ["reveal"]);
  if (belowZeroRevealsLeft(player) <= 0) throw new BelowZeroGameError("Ya has destapado tus dos cartas", 409);
  const cell = belowZeroCell(player, index);
  if (cell.up) throw new BelowZeroGameError("Esa carta ya está destapada", 409);
  cell.up = true;
  beginBelowZeroPlayIfReady(room, now, randomInt);
  touchBelowZeroRevision(room, now);
}

function belowZeroRevealsLeft(player) {
  if (!player.cells?.length) return 0;
  return Math.max(0, BELOWZERO_INITIAL_REVEALS - player.cells.filter((cell) => cell?.up).length);
}

function autoRevealBelowZero(player, randomInt) {
  while (belowZeroRevealsLeft(player) > 0) {
    const hidden = player.cells.filter((cell) => !cell.up);
    hidden[randomInt(hidden.length)].up = true;
  }
}

function beginBelowZeroPlayIfReady(room, now, randomInt) {
  const active = belowZeroActivePlayers(room);
  // Se han ido todos los que tenían cartas y queda alguien esperando a la siguiente.
  if (!active.length) return finishBelowZeroRound(room, now);
  if (active.some((player) => belowZeroRevealsLeft(player) > 0)) return;
  let starter = active.find((player) => player.id === room.starterId);
  if (!starter) {
    // Primera ronda (o quien cerró se ha ido): abre la suma visible más alta.
    const sums = active.map((player) => belowZeroVisibleSum(player));
    const best = Math.max(...sums);
    const tied = active.filter((player, index) => sums[index] === best);
    starter = tied[randomInt(tied.length)];
  }
  room.phase = "play";
  room.lastEvent = { type: "play-start", playerId: starter.id, at: now };
  setBelowZeroTurn(room, starter.id, now);
}

function setBelowZeroTurn(room, playerId, now) {
  room.turnId = playerId;
  room.turnNumber = Number(room.turnNumber || 0) + 1;
  room.turnAt = now;
  room.drawn = null;
}

// Con cartas repartidas y sin haberse ido. En el orden de los asientos.
function belowZeroActivePlayers(room) {
  return room.players.filter((player) => player.cells?.length && !player.left);
}

export function drawBelowZeroCard(room, player, now = Date.now(), randomInt = randomBelowZeroInt) {
  requireBelowZeroTurn(room, player);
  if (room.drawn !== null) throw new BelowZeroGameError("Ya has robado una carta", 409);
  if (!room.deck.length) {
    // Mazo agotado: se baraja el descarte menos la carta de arriba.
    const kept = room.discard.pop();
    room.deck = shuffleBelowZeroItems(room.discard, randomInt);
    room.discard = [kept];
  }
  room.drawn = room.deck.pop();
  touchBelowZeroRevision(room, now);
}

// Coloca la carta robada (source "drawn") o la de arriba del descarte ("discard").
export function placeBelowZeroCard(room, player, { source, index } = {}, now = Date.now()) {
  requireBelowZeroTurn(room, player);
  if (source !== "drawn" && source !== "discard") throw new BelowZeroGameError("Origen de la carta no válido");
  if (source === "drawn" && room.drawn === null) throw new BelowZeroGameError("Primero roba una carta", 409);
  if (source === "discard" && room.drawn !== null) throw new BelowZeroGameError("Ya has robado del mazo", 409);
  const cell = belowZeroCell(player, index);
  const value = source === "drawn" ? room.drawn : room.discard.pop();
  room.discard.push(cell.v);
  player.cells[Number(index)] = { v: value, up: true };
  finishBelowZeroTurn(room, player, { type: "place", source, value }, now);
}

// Descarta la carta robada y destapa una propia.
export function discardBelowZeroCard(room, player, index, now = Date.now()) {
  requireBelowZeroTurn(room, player);
  if (room.drawn === null) throw new BelowZeroGameError("Primero roba una carta", 409);
  const cell = belowZeroCell(player, index);
  if (cell.up) throw new BelowZeroGameError("Elige una carta tapada", 409);
  room.discard.push(room.drawn);
  cell.up = true;
  finishBelowZeroTurn(room, player, { type: "flip", value: cell.v }, now);
}

function finishBelowZeroTurn(room, player, event, now) {
  room.drawn = null;
  const cleared = clearBelowZeroColumns(room, player);
  const closes = !room.closerId && player.cells.every((cell) => !cell || cell.up);
  if (closes) {
    room.closerId = player.id;
    const seat = room.players.indexOf(player);
    const after = [...room.players.slice(seat + 1), ...room.players.slice(0, seat)];
    room.finalQueue = after.filter((item) => item.cells?.length).map((item) => item.id);
  }
  room.lastEvent = { ...event, playerId: player.id, cleared, closes, at: now };
  advanceBelowZeroTurn(room, now);
  touchBelowZeroRevision(room, now);
}

function advanceBelowZeroTurn(room, now) {
  const active = belowZeroActivePlayers(room);
  if (room.closerId) {
    let nextId = "";
    while (room.finalQueue.length && !nextId) {
      const id = room.finalQueue.shift();
      if (active.some((player) => player.id === id)) nextId = id;
    }
    if (nextId) setBelowZeroTurn(room, nextId, now);
    else finishBelowZeroRound(room, now);
    return;
  }
  const seat = room.players.findIndex((player) => player.id === room.turnId);
  const order = [...room.players.slice(seat + 1), ...room.players.slice(0, seat + 1)];
  const next = order.find((player) => active.includes(player));
  if (next) setBelowZeroTurn(room, next.id, now);
  else finishBelowZeroRound(room, now);
}

// Retira las columnas con tres cartas iguales y visibles. Van al descarte, encima de
// la carta que se acabe de cambiar.
function clearBelowZeroColumns(room, player) {
  let cleared = 0;
  for (let column = 0; column < BELOWZERO_COLUMNS; column += 1) {
    const indexes = Array.from({ length: BELOWZERO_ROWS }, (_, row) => column + row * BELOWZERO_COLUMNS);
    const cells = indexes.map((index) => player.cells[index]);
    if (!cells.every((cell) => cell?.up && cell.v === cells[0].v)) continue;
    cells.forEach((cell) => room.discard.push(cell.v));
    indexes.forEach((index) => { player.cells[index] = null; });
    cleared += 1;
  }
  return cleared;
}

function finishBelowZeroRound(room, now) {
  // Quien se ha ido no puntúa en esta ronda: sus cartas tapadas acabarían la partida.
  const active = belowZeroActivePlayers(room);
  room.players.forEach((player) => {
    (player.cells || []).forEach((cell) => { if (cell) cell.up = true; });
    if (player.cells?.length) clearBelowZeroColumns(room, player);
  });
  const scores = {};
  active.forEach((player) => { scores[player.id] = belowZeroVisibleSum(player); });
  const closerScore = scores[room.closerId];
  const beaten = active.some((player) => player.id !== room.closerId && scores[player.id] <= closerScore);
  const doubled = closerScore > 0 && beaten;
  if (doubled) scores[room.closerId] = closerScore * 2;
  active.forEach((player) => { player.total = Number(player.total || 0) + scores[player.id]; });
  room.history.push({ round: room.round, closerId: room.closerId, doubled, scores });
  room.starterId = room.closerId;
  room.gameOver = active.some((player) => player.total >= room.limit);
  room.phase = "round-end";
  room.turnId = "";
  room.drawn = null;
  room.lastEvent = { type: "round-end", round: room.round, at: now };
}

// `baseRound` es la ronda que veía quien pulsó: un doble toque no reparte dos veces.
export function nextBelowZeroRound(room, player, baseRound, now = Date.now(), randomInt = randomBelowZeroInt) {
  requireBelowZeroManager(room, player, now);
  if (room.phase !== "round-end" || Number(baseRound) !== Number(room.round)) return { advanced: false };
  if (room.gameOver) {
    room.phase = "ended";
    room.lastEvent = { type: "game-end", at: now };
    touchBelowZeroRevision(room, now);
    return { advanced: true };
  }
  if (room.players.filter((item) => !item.left).length < BELOWZERO_MIN_PLAYERS) {
    throw new BelowZeroGameError(`Hacen falta al menos ${BELOWZERO_MIN_PLAYERS} jugadores`, 409);
  }
  dealBelowZeroRound(room, now, randomInt);
  return { advanced: true };
}

// A quién espera la mesa y lleva más de BELOWZERO_SKIP_MS sin conexión.
function belowZeroSkippable(room, now) {
  const waiting = room.phase === "play"
    ? belowZeroActivePlayers(room).filter((player) => player.id === room.turnId)
    : room.phase === "reveal" ? belowZeroActivePlayers(room).filter((player) => belowZeroRevealsLeft(player) > 0) : [];
  return waiting.filter((player) => isAwayBelowZeroPlayer(player, now));
}

export function skipBelowZeroPlayer(room, player, baseTurn, now = Date.now(), randomInt = randomBelowZeroInt) {
  requireBelowZeroManager(room, player, now);
  if (Number(baseTurn) !== Number(room.turnNumber)) return { skipped: false };
  const targets = belowZeroSkippable(room, now);
  if (!targets.length) throw new BelowZeroGameError("Nadie lleva tanto tiempo desconectado", 409);
  if (room.phase === "reveal") {
    targets.forEach((target) => autoRevealBelowZero(target, randomInt));
    beginBelowZeroPlayIfReady(room, now, randomInt);
  } else {
    passBelowZeroTurn(room, now);
  }
  touchBelowZeroRevision(room, now);
  return { skipped: true };
}

function passBelowZeroTurn(room, now) {
  if (room.drawn !== null) room.discard.push(room.drawn);
  room.drawn = null;
  room.lastEvent = { type: "skip", playerId: room.turnId, at: now };
  advanceBelowZeroTurn(room, now);
}

export function restartBelowZeroGame(room, player, { again } = {}, now = Date.now(), randomInt = randomBelowZeroInt) {
  if (!isBelowZeroHost(room, player)) throw new BelowZeroGameError("Solo el anfitrión puede reiniciar", 403);
  if (room.phase === "lobby") return;
  Object.assign(room, emptyBelowZeroGame());
  // Quien se fue durante la partida anterior ya no ocupa sitio en la nueva.
  room.players = room.players.filter((item) => !item.left);
  room.players.forEach((item) => {
    item.cells = [];
    item.total = 0;
  });
  touchBelowZeroRevision(room, now);
  if (again && room.players.length >= BELOWZERO_MIN_PLAYERS) startBelowZeroGame(room, player, now, randomInt);
}

export function kickBelowZeroPlayer(room, player, targetId, now = Date.now()) {
  if (!isBelowZeroHost(room, player)) throw new BelowZeroGameError("Solo el anfitrión puede expulsar", 403);
  if (room.phase !== "lobby") throw new BelowZeroGameError("Solo se puede expulsar antes de empezar", 409);
  const target = room.players.find((item) => item.id === String(targetId || ""));
  if (!target || target.id === player.id) throw new BelowZeroGameError("Jugador no válido");
  room.players = room.players.filter((item) => item.id !== target.id);
  touchBelowZeroRevision(room, now);
}

// En el lobby salir te quita de la lista. Con la partida en marcha guardas cartas y
// puntos, y puedes volver con tu nombre.
export function leaveBelowZeroRoom(room, player, now = Date.now(), randomInt = randomBelowZeroInt) {
  if (room.phase === "lobby") room.players = room.players.filter((item) => item.id !== player.id);
  else {
    player.token = "";
    player.left = true;
  }
  const humans = room.players.filter((item) => !item.isBot && !item.left);
  if (room.hostId === player.id && humans.length) room.hostId = humans[0].id;
  if (humans.length) {
    if (room.phase === "play" && room.turnId === player.id) passBelowZeroTurn(room, now);
    else if (room.phase === "reveal") beginBelowZeroPlayIfReady(room, now, randomInt);
  }
  touchBelowZeroRevision(room, now);
  return { closeRoom: humans.length === 0 };
}

// --- Bots ----------------------------------------------------------------

// Los bots juegan de forma perezosa, al leer o cambiar la sala, un turno cada
// BELOWZERO_BOT_TURN_MS. El bucle acotado los pone al día si nadie sondeó.
export function advanceBelowZeroBots(room, now = Date.now(), randomInt = randomBelowZeroInt) {
  let changed = false;
  for (let step = 0; step < BELOWZERO_MAX_PLAYERS; step += 1) {
    if (room.phase !== "play") break;
    const bot = room.players.find((player) => player.id === room.turnId);
    const dueAt = Number(room.turnAt || 0) + BELOWZERO_BOT_TURN_MS;
    if (!bot?.isBot || now < dueAt) break;
    playBelowZeroBotTurn(room, bot, dueAt, randomInt);
    changed = true;
  }
  return changed;
}

// Juega solo con lo que vería una persona: sus cartas visibles y el descarte.
export function playBelowZeroBotTurn(room, bot, now = Date.now(), randomInt = randomBelowZeroInt) {
  const topOption = bestBelowZeroSwap(bot, room.discard[room.discard.length - 1]);
  if (topOption.gain >= 3) return placeBelowZeroCard(room, bot, { source: "discard", index: topOption.index }, now);
  drawBelowZeroCard(room, bot, now, randomInt);
  const drawnOption = bestBelowZeroSwap(bot, room.drawn);
  const hidden = bot.cells.map((cell, index) => (cell && !cell.up ? index : -1)).filter((index) => index >= 0);
  if (drawnOption.gain >= 1 || !hidden.length) return placeBelowZeroCard(room, bot, { source: "drawn", index: drawnOption.index }, now);
  return discardBelowZeroCard(room, bot, hidden[randomInt(hidden.length)], now);
}

function bestBelowZeroSwap(player, value) {
  let best = { index: -1, gain: -Infinity };
  player.cells.forEach((cell, index) => {
    if (!cell) return;
    const column = index % BELOWZERO_COLUMNS;
    const mates = [0, 1, 2].map((row) => column + row * BELOWZERO_COLUMNS).filter((other) => other !== index).map((other) => player.cells[other]);
    const completes = mates.every((mate) => mate?.up && mate.v === value);
    const current = cell.up ? cell.v : BELOWZERO_HIDDEN_VALUE;
    const gain = completes ? current + 2 * value : current - value;
    if (gain > best.gain) best = { index, gain };
  });
  return best;
}

// --- Despacho compartido ---------------------------------------------------

export const BELOWZERO_ACTIONS = [
  "join", "limit", "start", "reveal", "draw", "place", "discard", "next-round", "skip", "kick", "restart", "leave"
];

// Aplica una acción POST sobre la sala. server.js y worker.js solo cargan, llaman
// aquí y guardan: así las reglas y la validación viven en un único sitio.
export function applyBelowZeroAction(room, action, body = {}, now = Date.now()) {
  if (!BELOWZERO_ACTIONS.includes(action)) throw new BelowZeroGameError("Acción no válida", 404);
  advanceBelowZeroBots(room, now);
  if (action === "join") {
    const identity = normalizeBelowZeroIdentity(body);
    if (!identity) throw new BelowZeroGameError("Los datos del jugador no son válidos");
    const joined = joinBelowZeroRoom(room, identity, now);
    return { player: joined.player, status: joined.created ? 201 : 200 };
  }
  const player = touchBelowZeroRoom(room, body.playerId, body.token, now);
  if (!player) throw new BelowZeroGameError("Sesión no válida o reemplazada", 401);
  // Una petición repetida (reintento, doble toque) devuelve el estado sin jugar otra vez.
  const actionId = cleanBelowZeroText(body.actionId, 64);
  const replayKey = actionId ? `${player.id}:${actionId}` : "";
  if (replayKey && (room.recentActions || []).includes(replayKey)) return { player, status: 200 };
  let closeRoom = false;
  if (action === "limit") setBelowZeroLimit(room, player, body.limit, now);
  else if (action === "start") startBelowZeroGame(room, player, now);
  else if (action === "reveal") revealBelowZeroCard(room, player, body.index, now);
  else if (action === "draw") drawBelowZeroCard(room, player, now);
  else if (action === "place") placeBelowZeroCard(room, player, { source: body.source, index: body.index }, now);
  else if (action === "discard") discardBelowZeroCard(room, player, body.index, now);
  else if (action === "next-round") nextBelowZeroRound(room, player, body.baseRound, now);
  else if (action === "skip") skipBelowZeroPlayer(room, player, body.baseTurn, now);
  else if (action === "kick") kickBelowZeroPlayer(room, player, body.targetId, now);
  else if (action === "restart") restartBelowZeroGame(room, player, { again: Boolean(body.again) }, now);
  else if (action === "leave") closeRoom = leaveBelowZeroRoom(room, player, now).closeRoom;
  if (replayKey) room.recentActions = [...(room.recentActions || []), replayKey].slice(-BELOWZERO_RECENT_ACTION_LIMIT);
  return { player, status: 200, left: action === "leave", closeRoom };
}

// Lectura (sondeo). `changed` indica si jugó algún bot y por tanto hay que guardar.
export function readBelowZeroRoom(room, { playerId, token } = {}, now = Date.now()) {
  const changed = advanceBelowZeroBots(room, now);
  return { changed, player: authenticateBelowZeroPlayer(room, { playerId, token }) };
}

// --- Respuesta -----------------------------------------------------------

// Construida para UN jugador. Una carta tapada viaja como { up: false }, sin valor,
// también para su dueño: con las herramientas del navegador podría verla. La carta
// robada solo le llega a quien la ha robado y del mazo solo sale cuántas quedan.
export function belowZeroRoomResponse(room, viewer, now = Date.now()) {
  if (!viewer) throw new BelowZeroGameError("Sesión no válida o reemplazada", 401);
  const inGame = room.phase !== "lobby";
  const myTurn = room.phase === "play" && room.turnId === viewer.id;
  const lastRound = room.history?.length ? room.history[room.history.length - 1] : null;
  const standing = room.players.filter((player) => !player.left);
  const best = Math.min(...standing.map((player) => Number(player.total || 0)));
  const canManage = canManageBelowZeroRoom(room, viewer, now);
  return {
    roomName: room.roomName,
    phase: room.phase,
    round: Number(room.round || 0),
    limit: room.limit,
    limits: [...BELOWZERO_LIMITS],
    minPlayers: BELOWZERO_MIN_PLAYERS,
    maxPlayers: BELOWZERO_MAX_PLAYERS,
    testMode: Boolean(room.testMode),
    revision: Number(room.revision || 0),
    turnId: room.turnId || "",
    turnNumber: Number(room.turnNumber || 0),
    closerId: room.closerId || "",
    gameOver: Boolean(room.gameOver),
    deckCount: room.deck?.length || 0,
    discardTop: room.discard?.length ? room.discard[room.discard.length - 1] : null,
    someoneHolds: room.drawn !== null,
    drawn: myTurn ? room.drawn : null,
    skippable: belowZeroSkippable(room, now).map((player) => player.id),
    canManage,
    players: room.players.map((player) => ({
      id: player.id,
      name: player.name,
      isHost: player.id === room.hostId,
      isSelf: player.id === viewer.id,
      isBot: Boolean(player.isBot),
      left: Boolean(player.left),
      connected: player.isBot || player.id === viewer.id || (!player.left && now - Number(player.lastSeen || 0) < BELOWZERO_CONNECTED_MS),
      total: Number(player.total || 0),
      visible: belowZeroVisibleSum(player),
      revealsLeft: room.phase === "reveal" ? belowZeroRevealsLeft(player) : 0,
      cells: inGame ? (player.cells || []).map((cell) => (cell ? (cell.up ? { up: true, v: cell.v } : { up: false }) : null)) : []
    })),
    history: (room.history || []).map((entry) => ({ ...entry, scores: { ...entry.scores } })),
    lastRound: room.phase === "round-end" && lastRound ? { ...lastRound, scores: { ...lastRound.scores } } : null,
    winners: room.phase === "ended" ? standing.filter((player) => Number(player.total || 0) === best).map((player) => player.id) : [],
    lastEvent: room.lastEvent ? { ...room.lastEvent } : null,
    player: {
      id: viewer.id,
      token: viewer.token,
      name: viewer.name,
      isHost: isBelowZeroHost(room, viewer)
    }
  };
}

// --- Utilidades ----------------------------------------------------------

export function belowZeroVisibleSum(player) {
  return (player.cells || []).reduce((sum, cell) => sum + (cell?.up ? cell.v : 0), 0);
}

function belowZeroCell(player, index) {
  const position = typeof index === "number" ? index : NaN;
  const cell = Number.isInteger(position) ? player.cells?.[position] : null;
  if (!cell) throw new BelowZeroGameError("Carta no válida");
  return cell;
}

function requireBelowZeroPhase(room, phases) {
  if (!phases.includes(room.phase)) throw new BelowZeroGameError("Esta acción no está disponible ahora", 409);
}

function requireBelowZeroTurn(room, player) {
  requireBelowZeroPhase(room, ["play"]);
  if (room.turnId !== player.id) throw new BelowZeroGameError("No es tu turno", 409);
}

function createBelowZeroPlayer(identity, seatNumber, isBot, now) {
  return {
    id: randomBelowZeroId(),
    token: isBot ? "" : randomBelowZeroToken(),
    name: identity.name,
    seatNumber,
    isBot: Boolean(isBot),
    cells: [],
    total: 0,
    lastSeen: now
  };
}

function touchBelowZeroRevision(room, now = Date.now()) {
  room.revision = Number(room.revision || 0) + 1;
  room.updatedAt = now;
}

// Fisher-Yates con aleatoriedad criptográfica. Un sort() con Math.random no es uniforme.
export function shuffleBelowZeroItems(items, randomInt = randomBelowZeroInt) {
  for (let index = items.length - 1; index > 0; index -= 1) {
    const target = randomInt(index + 1);
    [items[index], items[target]] = [items[target], items[index]];
  }
  return items;
}

function randomBelowZeroInt(bound) {
  const cryptoApi = globalThis.crypto;
  if (!cryptoApi?.getRandomValues) return Math.floor(Math.random() * bound);
  // Muestreo con rechazo para que el módulo no sesgue el reparto.
  const limit = Math.floor(0xffffffff / bound) * bound;
  const buffer = new Uint32Array(1);
  let value = 0;
  do {
    cryptoApi.getRandomValues(buffer);
    value = buffer[0];
  } while (value >= limit);
  return value % bound;
}

function clampBelowZeroInt(value, min, max) {
  const number = Math.trunc(Number(value));
  if (!Number.isFinite(number)) return min;
  return Math.min(max, Math.max(min, number));
}

function cleanBelowZeroText(value, maxLength) {
  return String(value || "").trim().replace(/\s+/g, " ").slice(0, maxLength);
}

function randomBelowZeroId() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function randomBelowZeroToken() {
  return `${randomBelowZeroId()}${randomBelowZeroId()}`.replace(/-/g, "");
}
