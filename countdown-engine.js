// Cuenta Atrás: dos equipos ocultos (Azul y Rojo) repartidos en dos salas físicas.
// El Azul protege al Presidente; el Rojo quiere que la Bomba acabe en su misma sala.
// Cada ronda los líderes intercambian rehenes; tras la última, si Presidente y Bomba
// comparten sala gana el Rojo, si no el Azul.
//
// Igual que mind-engine.js y numbers-engine.js, es agnóstico del runtime (Node y
// Cloudflare Workers): no toca red, disco ni base de datos. Los backends lo envuelven
// con persistencia y autenticación. Las fases con reloj avanzan de forma perezosa:
// advanceCountdownTimedPhases() se llama al principio de cada lectura y mutación.

export const COUNTDOWN_MIN_PLAYERS = 6;
export const COUNTDOWN_MAX_PLAYERS = 20;
export const COUNTDOWN_TOTAL_ROUNDS = 3;
export const COUNTDOWN_ROOM_RECONNECT_MS = 2 * 60 * 60 * 1000;
export const COUNTDOWN_CONNECTED_MS = 30_000;
// El sondeo solo escribe lastSeen en almacenamiento cada tantos ms (ver worker.js).
export const COUNTDOWN_HEARTBEAT_MS = 10_000;
// Tiempo para cambiar de habitación entre rondas si el anfitrión no pulsa "seguir".
export const COUNTDOWN_INTERMISSION_MS = 90_000;
// Tiempo del Apostador para elegir equipo antes de la revelación.
export const COUNTDOWN_GAMBLE_MS = 60_000;
export const COUNTDOWN_SHARE_LIMIT = 200;
export const COUNTDOWN_DURATIONS = {
  short: [120, 90, 60],
  normal: [180, 120, 60],
  long: [300, 180, 60]
};
export const COUNTDOWN_SHARE_KINDS = ["color", "card"];
export const COUNTDOWN_ROOMS = ["A", "B"];
// Modo prueba: el anfitrión rellena la sala con bots y puede "ser" cualquiera de ellos.
export const COUNTDOWN_MIN_BOTS = COUNTDOWN_MIN_PLAYERS - 1;
export const COUNTDOWN_MAX_BOTS = 11;

const COUNTDOWN_BOT_NAMES = [
  "Bot Búho", "Bot Zorro", "Bot Pulpo", "Bot Robot", "Bot Alien", "Bot Gato",
  "Bot Tigre", "Bot Panda", "Bot Koala", "Bot Rana", "Bot Oso"
];

export class CountdownGameError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = "CountdownGameError";
    this.status = status;
  }
}

// Rehenes por ronda según el total de jugadores. Siempre el mismo número en las dos
// salas, así el tamaño de cada sala no cambia con los intercambios.
export function countdownHostagesFor(playerCount) {
  if (playerCount <= 10) return [1, 1, 1];
  if (playerCount <= 15) return [2, 1, 1];
  return [3, 2, 1];
}

export function normalizeCountdownRoomKey(value) {
  return cleanCountdownText(value, 16).toLocaleLowerCase();
}

export function normalizeCountdownIdentity(value) {
  const name = cleanCountdownText(value?.playerName, 16);
  return name ? { name } : null;
}

export function normalizeCountdownDuration(value) {
  const key = String(value || "");
  return Object.hasOwn(COUNTDOWN_DURATIONS, key) ? key : "normal";
}

export function createCountdownRoom(value, now = Date.now()) {
  const key = normalizeCountdownRoomKey(value?.roomName);
  const roomName = cleanCountdownText(value?.roomName, 16);
  const identity = normalizeCountdownIdentity(value);
  if (!key || !roomName || !identity) return null;
  const testMode = Boolean(value?.testMode);
  const botCount = testMode ? clampCountdownInt(value?.botCount, COUNTDOWN_MIN_BOTS, COUNTDOWN_MAX_BOTS) : 0;
  const host = createCountdownPlayer(identity, 1, false, now);
  const bots = COUNTDOWN_BOT_NAMES.slice(0, botCount).map((name, index) => createCountdownPlayer({ name }, index + 2, true, now));
  return {
    key,
    roomName,
    hostId: host.id,
    players: [host, ...bots],
    // Lo lee gameDirectoryEntry() para mostrar "3/20" en el listado de salas activas.
    maxPlayers: COUNTDOWN_MAX_PLAYERS,
    testMode,
    duration: normalizeCountdownDuration(value?.duration),
    ...emptyCountdownGame(),
    revision: 0,
    createdAt: now,
    updatedAt: now
  };
}

// Todo lo que pertenece a una partida concreta. restart vuelve a este estado.
function emptyCountdownGame() {
  return {
    // lobby → intermission → round → intermission → … → round → (gamble) → ended
    phase: "lobby",
    round: 0,
    phaseEndsAt: 0,
    hostagesPerRound: [],
    leaders: { A: "", B: "" },
    hostages: { A: [], B: [] },
    // votes[votanteId] = candidatoId (solo dentro de la misma sala).
    votes: {},
    shares: [],
    // reveals[jugadorId] = lo que ese jugador ha visto de otros.
    reveals: {},
    exchanges: [],
    gamble: "",
    result: null,
    lastEvent: null
  };
}

export function joinCountdownRoom(room, identity, now = Date.now()) {
  const existing = room.players.find((player) => !player.isBot && player.name.toLocaleLowerCase() === identity.name.toLocaleLowerCase());
  if (existing) {
    // Reconexión por nombre: token nuevo, mismo jugador, mismo rol y misma sala.
    existing.token = randomCountdownToken();
    existing.lastSeen = now;
    existing.left = false;
    touchCountdownRevision(room, now);
    return { player: existing, created: false };
  }
  if (room.testMode) throw new CountdownGameError("Es una sala de prueba con bots: no admite más jugadores", 409);
  if (room.phase !== "lobby") throw new CountdownGameError("La partida ya ha empezado", 409);
  if (room.players.length >= COUNTDOWN_MAX_PLAYERS) throw new CountdownGameError("La sala está llena", 409);
  const seatNumber = Math.max(0, ...room.players.map((player) => Number(player.seatNumber) || 0)) + 1;
  const player = createCountdownPlayer(identity, seatNumber, false, now);
  room.players.push(player);
  touchCountdownRevision(room, now);
  return { player, created: true };
}

export function authenticateCountdownPlayer(room, value) {
  const id = String(value?.playerId || "");
  const token = String(value?.token || "");
  if (!id || !token) return null;
  return room?.players.find((player) => !player.isBot && player.id === id && player.token === token) || null;
}

export function touchCountdownRoom(room, playerId, token, now = Date.now()) {
  const player = authenticateCountdownPlayer(room, { playerId, token });
  if (player) player.lastSeen = now;
  return player;
}

// En modo prueba el anfitrión puede actuar "como" uno de sus bots. Fuera de ese
// caso, la persona que actúa siempre es la de la sesión.
export function resolveCountdownActor(room, player, asPlayerId) {
  if (!player) return null;
  const target = String(asPlayerId || "");
  if (!target || target === player.id) return player;
  if (!room.testMode || !isCountdownHost(room, player)) throw new CountdownGameError("No puedes actuar en nombre de otro jugador", 403);
  const bot = room.players.find((item) => item.id === target && item.isBot);
  if (!bot) throw new CountdownGameError("Jugador no encontrado", 404);
  return bot;
}

export function isCountdownHost(room, player) {
  return Boolean(player && player.id === room.hostId);
}

export function isCountdownHostConnected(room, now = Date.now()) {
  const host = room.players.find((player) => player.id === room.hostId);
  return Boolean(host && now - Number(host.lastSeen || room.createdAt) < COUNTDOWN_ROOM_RECONNECT_MS);
}

export function isCountdownRoomJoinable(room) {
  return Array.isArray(room?.players) && room.phase === "lobby" && !room.testMode && room.players.length < COUNTDOWN_MAX_PLAYERS;
}

// --- Partida -------------------------------------------------------------

export function startCountdownGame(room, player, { duration } = {}, now = Date.now(), randomInt = randomCountdownInt) {
  if (!isCountdownHost(room, player)) throw new CountdownGameError("Solo el anfitrión puede empezar", 403);
  if (room.phase !== "lobby") throw new CountdownGameError("La partida ya ha empezado", 409);
  if (room.players.length < COUNTDOWN_MIN_PLAYERS) {
    throw new CountdownGameError(`Hacen falta al menos ${COUNTDOWN_MIN_PLAYERS} jugadores`, 409);
  }
  if (duration !== undefined && duration !== null && duration !== "") room.duration = normalizeCountdownDuration(duration);
  Object.assign(room, emptyCountdownGame());
  assignCountdownRoles(room.players, randomInt);
  assignCountdownRooms(room.players, randomInt);
  room.hostagesPerRound = countdownHostagesFor(room.players.length);
  COUNTDOWN_ROOMS.forEach((roomId) => {
    const members = countdownMembers(room, roomId);
    room.leaders[roomId] = members[randomInt(members.length)].id;
  });
  room.phase = "intermission";
  room.phaseEndsAt = now + COUNTDOWN_INTERMISSION_MS;
  room.lastEvent = { type: "game-start", at: now };
  touchCountdownRevision(room, now);
}

// Roles: Presidente + Azules, Bomba + Rojos a partes iguales y, si el total es
// impar, un Apostador gris. El reparto es uniforme (Fisher-Yates criptográfico).
export function assignCountdownRoles(players, randomInt = randomCountdownInt) {
  const total = players.length;
  const hasGambler = total % 2 === 1;
  const perTeam = Math.floor(total / 2);
  const deck = [
    { team: "blue", role: "president" },
    ...Array.from({ length: perTeam - 1 }, () => ({ team: "blue", role: "blue" })),
    { team: "red", role: "bomber" },
    ...Array.from({ length: perTeam - 1 }, () => ({ team: "red", role: "red" })),
    ...(hasGambler ? [{ team: "grey", role: "gambler" }] : [])
  ];
  shuffleCountdownItems(deck, randomInt);
  players.forEach((player, index) => {
    player.team = deck[index].team;
    player.role = deck[index].role;
  });
}

export function assignCountdownRooms(players, randomInt = randomCountdownInt) {
  const order = shuffleCountdownItems(players.map((player) => player.id), randomInt);
  const sizeA = Math.ceil(order.length / 2);
  const inA = new Set(order.slice(0, sizeA));
  players.forEach((player) => {
    player.room = inA.has(player.id) ? "A" : "B";
  });
}

// El anfitrión pasa de la pausa entre rondas a la siguiente ronda, termina la
// ronda en curso antes de tiempo o cierra la apuesta del Apostador.
// `basePhase`/`baseRound` son lo que veía al pulsar: si ya no coinciden, otra
// petición avanzó antes (doble clic, el reloj) y esta no hace nada.
export function nextCountdownPhase(room, player, { basePhase, baseRound } = {}, now = Date.now(), randomInt = randomCountdownInt) {
  if (!isCountdownHost(room, player)) throw new CountdownGameError("Solo el anfitrión puede avanzar la partida", 403);
  if (basePhase && basePhase !== room.phase) return { advanced: false };
  if (baseRound !== undefined && baseRound !== null && baseRound !== "" && Number(baseRound) !== Number(room.round)) return { advanced: false };
  if (room.phase === "intermission") startCountdownRound(room, now);
  else if (room.phase === "round") endCountdownRound(room, now, randomInt);
  else if (room.phase === "gamble") finishCountdownGame(room, now);
  else return { advanced: false };
  touchCountdownRevision(room, now);
  return { advanced: true };
}

export function advanceCountdownTimedPhases(room, now = Date.now(), randomInt = randomCountdownInt) {
  let changed = false;
  if (room.testMode && room.phase === "round") changed = answerCountdownBotShares(room, now) || changed;
  // Un bucle acotado: si el sondeo llega muy tarde, puede haber vencido más de una fase.
  for (let step = 0; step < 4; step += 1) {
    if (!room.phaseEndsAt || now < room.phaseEndsAt) break;
    if (room.phase === "round") endCountdownRound(room, room.phaseEndsAt, randomInt);
    else if (room.phase === "intermission") startCountdownRound(room, room.phaseEndsAt);
    else if (room.phase === "gamble") finishCountdownGame(room, room.phaseEndsAt);
    else break;
    changed = true;
  }
  if (changed) touchCountdownRevision(room, now);
  return changed;
}

function startCountdownRound(room, now) {
  room.round = Number(room.round || 0) + 1;
  room.phase = "round";
  const seconds = (COUNTDOWN_DURATIONS[room.duration] || COUNTDOWN_DURATIONS.normal)[room.round - 1] || 60;
  room.phaseEndsAt = now + seconds * 1000;
  room.hostages = { A: [], B: [] };
  room.lastEvent = { type: "round-start", round: room.round, at: now };
}

// Fin de ronda: se completan al azar los rehenes que falten (nadie puede bloquear
// la partida no eligiendo) y se intercambian a la vez los de las dos salas.
function endCountdownRound(room, now, randomInt) {
  const count = countdownHostagesNeeded(room);
  const moving = {};
  COUNTDOWN_ROOMS.forEach((roomId) => {
    const leaderId = room.leaders[roomId];
    const eligible = countdownMembers(room, roomId).filter((player) => player.id !== leaderId);
    const chosen = (room.hostages[roomId] || []).filter((id) => eligible.some((player) => player.id === id)).slice(0, count);
    const rest = shuffleCountdownItems(eligible.filter((player) => !chosen.includes(player.id)).map((player) => player.id), randomInt);
    moving[roomId] = [...chosen, ...rest.slice(0, count - chosen.length)];
  });
  const movers = new Set([...moving.A, ...moving.B]);
  room.players.forEach((player) => {
    if (moving.A.includes(player.id)) player.room = "B";
    else if (moving.B.includes(player.id)) player.room = "A";
  });
  // Quien cambia de sala pierde su voto y los votos que tenía: los votos son por sala.
  Object.keys(room.votes).forEach((voterId) => {
    if (movers.has(voterId) || movers.has(room.votes[voterId])) delete room.votes[voterId];
  });
  room.shares.forEach((share) => {
    if (share.status === "pending") share.status = "expired";
  });
  room.exchanges.push({ round: room.round, fromA: moving.A, fromB: moving.B, at: now });
  room.hostages = { A: [], B: [] };
  room.lastEvent = { type: "exchange", round: room.round, at: now };
  if (room.round < COUNTDOWN_TOTAL_ROUNDS) {
    room.phase = "intermission";
    room.phaseEndsAt = now + COUNTDOWN_INTERMISSION_MS;
  } else if (room.players.some((player) => player.role === "gambler")) {
    room.phase = "gamble";
    room.phaseEndsAt = now + COUNTDOWN_GAMBLE_MS;
  } else {
    finishCountdownGame(room, now);
  }
}

function finishCountdownGame(room, now) {
  const president = room.players.find((player) => player.role === "president");
  const bomber = room.players.find((player) => player.role === "bomber");
  const sameRoom = Boolean(president && bomber && president.room === bomber.room);
  const winner = sameRoom ? "red" : "blue";
  room.phase = "ended";
  room.phaseEndsAt = 0;
  room.result = {
    winner,
    sameRoom,
    presidentId: president?.id || "",
    bomberId: bomber?.id || "",
    presidentRoom: president?.room || "",
    bomberRoom: bomber?.room || "",
    gamble: room.gamble || "",
    gamblerWon: Boolean(room.gamble && room.gamble === winner)
  };
  room.lastEvent = { type: "game-end", winner, at: now };
}

export function restartCountdownGame(room, player, now = Date.now()) {
  if (!isCountdownHost(room, player)) throw new CountdownGameError("Solo el anfitrión puede reiniciar", 403);
  Object.assign(room, emptyCountdownGame());
  room.players.forEach((item) => {
    delete item.team;
    delete item.role;
    delete item.room;
  });
  // Quien se fue durante la partida anterior ya no ocupa sitio en la nueva.
  room.players = room.players.filter((item) => !item.left);
  touchCountdownRevision(room, now);
}

export function countdownHostagesNeeded(room) {
  return Number(room.hostagesPerRound?.[Number(room.round) - 1] || 0);
}

export function countdownMembers(room, roomId) {
  return room.players.filter((player) => player.room === roomId);
}

// --- Líder ---------------------------------------------------------------

// Votar (o retirar el voto con candidateId vacío). Si alguien reúne más de la mitad
// de los votos de su sala, pasa a ser líder al instante.
export function voteCountdownLeader(room, actor, candidateId, now = Date.now()) {
  requireCountdownPhase(room, ["intermission", "round"]);
  const target = String(candidateId || "");
  if (!target) {
    delete room.votes[actor.id];
    touchCountdownRevision(room, now);
    return { leaderChanged: false };
  }
  const candidate = room.players.find((player) => player.id === target);
  if (!candidate || candidate.room !== actor.room) throw new CountdownGameError("Solo puedes votar a alguien de tu sala");
  room.votes[actor.id] = candidate.id;
  const leaderChanged = applyCountdownMajority(room, actor.room, now);
  touchCountdownRevision(room, now);
  return { leaderChanged };
}

function applyCountdownMajority(room, roomId, now) {
  const members = countdownMembers(room, roomId);
  const ids = new Set(members.map((player) => player.id));
  const tally = {};
  Object.entries(room.votes).forEach(([voterId, candidateId]) => {
    if (ids.has(voterId) && ids.has(candidateId)) tally[candidateId] = (tally[candidateId] || 0) + 1;
  });
  const winner = Object.keys(tally).find((id) => tally[id] * 2 > members.length);
  if (!winner || winner === room.leaders[roomId]) return false;
  room.leaders[roomId] = winner;
  // El líder nuevo empieza su propia selección de rehenes.
  room.hostages[roomId] = [];
  room.lastEvent = { type: "leader-change", room: roomId, playerId: winner, at: now };
  return true;
}

export function countdownVoteTally(room, roomId) {
  const members = countdownMembers(room, roomId);
  const ids = new Set(members.map((player) => player.id));
  const tally = {};
  Object.entries(room.votes || {}).forEach(([voterId, candidateId]) => {
    if (ids.has(voterId) && ids.has(candidateId)) tally[candidateId] = (tally[candidateId] || 0) + 1;
  });
  return tally;
}

// --- Rehenes -------------------------------------------------------------

export function chooseCountdownHostages(room, actor, ids, now = Date.now()) {
  requireCountdownPhase(room, ["round"]);
  const roomId = actor.room;
  if (room.leaders[roomId] !== actor.id) throw new CountdownGameError("Solo el líder de la sala elige rehenes", 403);
  const wanted = [...new Set((Array.isArray(ids) ? ids : []).map(String))];
  const needed = countdownHostagesNeeded(room);
  if (wanted.length > needed) throw new CountdownGameError(`Esta ronda se envían ${needed} rehenes`);
  wanted.forEach((id) => {
    const player = room.players.find((item) => item.id === id);
    if (!player || player.room !== roomId) throw new CountdownGameError("Los rehenes deben ser de tu sala");
    if (player.id === actor.id) throw new CountdownGameError("El líder no puede enviarse a sí mismo");
  });
  room.hostages[roomId] = wanted;
  touchCountdownRevision(room, now);
}

// --- Compartir -----------------------------------------------------------

export function requestCountdownShare(room, actor, { targetId, kind } = {}, now = Date.now()) {
  requireCountdownPhase(room, ["round"]);
  const shareKind = String(kind || "");
  if (!COUNTDOWN_SHARE_KINDS.includes(shareKind)) throw new CountdownGameError("Tipo de intercambio no válido");
  const target = room.players.find((player) => player.id === String(targetId || ""));
  if (!target || target.id === actor.id) throw new CountdownGameError("Jugador no válido");
  if (target.room !== actor.room) throw new CountdownGameError("Solo puedes compartir con alguien de tu sala");
  // Una petición nueva entre los mismos dos jugadores sustituye a la anterior.
  room.shares.forEach((share) => {
    if (share.status === "pending" && share.fromId === actor.id && share.toId === target.id) share.status = "cancelled";
  });
  const share = { id: randomCountdownId(), fromId: actor.id, toId: target.id, kind: shareKind, status: "pending", round: room.round, at: now };
  room.shares.push(share);
  if (room.shares.length > COUNTDOWN_SHARE_LIMIT) room.shares = room.shares.slice(-COUNTDOWN_SHARE_LIMIT);
  touchCountdownRevision(room, now);
  return share;
}

export function respondCountdownShare(room, actor, { shareId, accept } = {}, now = Date.now()) {
  requireCountdownPhase(room, ["round"]);
  const share = room.shares.find((item) => item.id === String(shareId || ""));
  if (!share || share.toId !== actor.id) throw new CountdownGameError("Petición no encontrada", 404);
  if (share.status !== "pending") return { applied: false };
  const from = room.players.find((player) => player.id === share.fromId);
  if (!from || from.room !== actor.room) {
    share.status = "expired";
    touchCountdownRevision(room, now);
    return { applied: false };
  }
  share.status = accept ? "accepted" : "rejected";
  // Compartir siempre es mutuo: los dos ven lo mismo del otro.
  if (accept) {
    recordCountdownReveal(room, actor.id, from, share.kind, now);
    recordCountdownReveal(room, from.id, actor, share.kind, now);
  }
  touchCountdownRevision(room, now);
  return { applied: true };
}

function recordCountdownReveal(room, viewerId, subject, kind, now) {
  const list = room.reveals[viewerId] || (room.reveals[viewerId] = []);
  list.push({ playerId: subject.id, kind, team: subject.team, role: kind === "card" ? subject.role : "", round: room.round, at: now });
}

function answerCountdownBotShares(room, now) {
  let changed = false;
  room.shares.forEach((share) => {
    if (share.status !== "pending") return;
    const target = room.players.find((player) => player.id === share.toId);
    if (!target?.isBot) return;
    respondCountdownShare(room, target, { shareId: share.id, accept: true }, now);
    changed = true;
  });
  return changed;
}

// --- Apostador -----------------------------------------------------------

export function placeCountdownGamble(room, actor, team, now = Date.now()) {
  requireCountdownPhase(room, ["gamble"]);
  if (actor.role !== "gambler") throw new CountdownGameError("Solo el Apostador puede apostar", 403);
  const choice = String(team || "");
  if (!["blue", "red"].includes(choice)) throw new CountdownGameError("Apuesta no válida");
  room.gamble = choice;
  finishCountdownGame(room, now);
  touchCountdownRevision(room, now);
}

// --- Salida --------------------------------------------------------------

export function kickCountdownPlayer(room, player, targetId, now = Date.now()) {
  if (!isCountdownHost(room, player)) throw new CountdownGameError("Solo el anfitrión puede expulsar", 403);
  if (room.phase !== "lobby") throw new CountdownGameError("Solo se puede expulsar antes de empezar", 409);
  const target = room.players.find((item) => item.id === String(targetId || ""));
  if (!target || target.id === player.id) throw new CountdownGameError("Jugador no válido");
  room.players = room.players.filter((item) => item.id !== target.id);
  touchCountdownRevision(room, now);
}

// En el lobby salir te quita de la lista. Con la partida en marcha tu carta sigue
// en juego (rol y sala), solo se invalida la sesión: puedes volver con tu nombre.
export function leaveCountdownRoom(room, player, now = Date.now()) {
  if (room.phase === "lobby") room.players = room.players.filter((item) => item.id !== player.id);
  else {
    player.token = "";
    player.left = true;
  }
  const humans = room.players.filter((item) => !item.isBot && !item.left);
  if (room.hostId === player.id && humans.length) room.hostId = humans[0].id;
  touchCountdownRevision(room, now);
  return { closeRoom: humans.length === 0 };
}

// --- Despacho compartido ---------------------------------------------------

export const COUNTDOWN_ACTIONS = [
  "join", "start", "next", "vote", "hostages", "share-request", "share-respond", "gamble", "kick", "restart", "leave"
];

// Aplica una acción POST sobre la sala. server.js y worker.js solo cargan, llaman
// aquí y guardan: así las reglas y la validación viven en un único sitio.
// Devuelve quién hizo la petición (`session`), desde qué jugador mira (`viewer`)
// y el código HTTP de éxito.
export function applyCountdownAction(room, action, body = {}, now = Date.now()) {
  if (!COUNTDOWN_ACTIONS.includes(action)) throw new CountdownGameError("Acción no válida", 404);
  advanceCountdownTimedPhases(room, now);
  if (action === "join") {
    const identity = normalizeCountdownIdentity(body);
    if (!identity) throw new CountdownGameError("Los datos del jugador no son válidos");
    const joined = joinCountdownRoom(room, identity, now);
    return { session: joined.player, viewer: joined.player, status: joined.created ? 201 : 200 };
  }
  const session = touchCountdownRoom(room, body.playerId, body.token, now);
  if (!session) throw new CountdownGameError("Sesión no válida o reemplazada", 401);
  const actor = resolveCountdownActor(room, session, body.asPlayerId);
  if (action === "start") startCountdownGame(room, session, { duration: body.duration }, now);
  else if (action === "next") nextCountdownPhase(room, session, { basePhase: body.basePhase, baseRound: body.baseRound }, now);
  else if (action === "vote") voteCountdownLeader(room, actor, body.candidateId, now);
  else if (action === "hostages") chooseCountdownHostages(room, actor, body.hostageIds, now);
  else if (action === "share-request") requestCountdownShare(room, actor, { targetId: body.targetId, kind: body.kind }, now);
  else if (action === "share-respond") respondCountdownShare(room, actor, { shareId: body.shareId, accept: Boolean(body.accept) }, now);
  else if (action === "gamble") placeCountdownGamble(room, actor, body.team, now);
  else if (action === "kick") kickCountdownPlayer(room, session, body.targetId, now);
  else if (action === "restart") restartCountdownGame(room, session, now);
  else if (action === "leave") return { session, viewer: session, status: 200, left: true, closeRoom: leaveCountdownRoom(room, session, now).closeRoom };
  return { session, viewer: actor, status: 200 };
}

// Lectura (sondeo). No lanza por sesión inválida aquí: countdownRoomResponse lo hace.
// `changed` indica si hubo que avanzar una fase con reloj (y por tanto guardar).
export function readCountdownRoom(room, { playerId, token, asPlayerId } = {}, now = Date.now()) {
  const changed = advanceCountdownTimedPhases(room, now);
  const session = authenticateCountdownPlayer(room, { playerId, token });
  const viewer = session ? resolveCountdownActor(room, session, asPlayerId) : null;
  return { changed, session, viewer };
}

// --- Respuesta -----------------------------------------------------------

// Construida para UN jugador (`viewer`). Los roles ajenos solo aparecen si el viewer
// los ha visto en un intercambio aceptado o la partida ha terminado. `session` es
// quien hizo la petición: distinto del viewer solo cuando el anfitrión de una sala
// de prueba mira desde un bot.
export function countdownRoomResponse(room, viewer, session = viewer, now = Date.now()) {
  if (!viewer || !session) throw new CountdownGameError("Sesión no válida o reemplazada", 401);
  const ended = room.phase === "ended";
  const inGame = room.phase !== "lobby";
  const knowledge = new Map();
  (room.reveals?.[viewer.id] || []).forEach((reveal) => {
    const known = knowledge.get(reveal.playerId) || { team: "", role: "" };
    known.team = reveal.team;
    if (reveal.role) known.role = reveal.role;
    knowledge.set(reveal.playerId, known);
  });
  const myRoomId = viewer.room || "";
  const myLeader = myRoomId ? room.leaders?.[myRoomId] : "";
  const tally = myRoomId ? countdownVoteTally(room, myRoomId) : {};
  const nameOf = (id) => room.players.find((player) => player.id === id)?.name || "";
  const lastExchange = room.exchanges?.length ? room.exchanges[room.exchanges.length - 1] : null;

  return {
    roomName: room.roomName,
    phase: room.phase,
    round: Number(room.round || 0),
    totalRounds: COUNTDOWN_TOTAL_ROUNDS,
    duration: room.duration,
    phaseEndsAt: Number(room.phaseEndsAt || 0),
    serverNow: now,
    hostagesNeeded: room.phase === "round" ? countdownHostagesNeeded(room) : 0,
    hostagesPerRound: [...(room.hostagesPerRound || [])],
    minPlayers: COUNTDOWN_MIN_PLAYERS,
    maxPlayers: COUNTDOWN_MAX_PLAYERS,
    testMode: Boolean(room.testMode),
    revision: Number(room.revision || 0),
    leaders: inGame ? { ...room.leaders } : { A: "", B: "" },
    lastEvent: room.lastEvent ? { ...room.lastEvent } : null,
    players: room.players
      .map((item) => {
        const isSelf = item.id === viewer.id;
        let known = null;
        if (ended) known = { team: item.team, role: item.role };
        else if (isSelf && inGame) known = { team: item.team, role: item.role };
        else if (knowledge.has(item.id)) known = { ...knowledge.get(item.id) };
        const sameRoom = Boolean(myRoomId && item.room === myRoomId);
        return {
          id: item.id,
          name: item.name,
          seatNumber: item.seatNumber,
          isHost: item.id === room.hostId,
          isSelf,
          isBot: Boolean(item.isBot),
          left: Boolean(item.left),
          connected: item.isBot || isSelf || (!item.left && now - Number(item.lastSeen || 0) < COUNTDOWN_CONNECTED_MS),
          // Las salas son públicas: en persona se ve quién está en cada habitación.
          room: inGame ? item.room : "",
          isLeader: inGame && (room.leaders?.A === item.id || room.leaders?.B === item.id),
          votes: sameRoom ? Number(tally[item.id] || 0) : 0,
          known
        };
      })
      .sort((a, b) => a.seatNumber - b.seatNumber),
    me: {
      id: viewer.id,
      name: viewer.name,
      isHost: isCountdownHost(room, viewer),
      isBot: Boolean(viewer.isBot),
      team: inGame ? viewer.team : "",
      role: inGame ? viewer.role : "",
      room: inGame ? myRoomId : "",
      isLeader: Boolean(inGame && myLeader === viewer.id),
      vote: room.votes?.[viewer.id] || "",
      // La selección de rehenes solo la ve la sala del líder: él la anuncia en voz alta.
      roomHostages: inGame && myRoomId ? [...(room.hostages?.[myRoomId] || [])] : [],
      reveals: (room.reveals?.[viewer.id] || []).map((reveal) => ({ ...reveal, name: nameOf(reveal.playerId) })),
      incoming: (room.shares || []).filter((share) => share.status === "pending" && share.toId === viewer.id)
        .map((share) => ({ id: share.id, fromId: share.fromId, name: nameOf(share.fromId), kind: share.kind })),
      outgoing: (room.shares || []).filter((share) => share.status === "pending" && share.fromId === viewer.id)
        .map((share) => ({ id: share.id, toId: share.toId, name: nameOf(share.toId), kind: share.kind }))
    },
    lastExchange: lastExchange ? { round: lastExchange.round, fromA: [...lastExchange.fromA], fromB: [...lastExchange.fromB] } : null,
    result: ended && room.result ? { ...room.result } : null,
    player: {
      id: session.id,
      token: session.token,
      name: session.name,
      isHost: isCountdownHost(room, session)
    },
    // Solo el anfitrión de una sala de prueba puede cambiar de punto de vista.
    viewAs: room.testMode && isCountdownHost(room, session)
      ? room.players.map((item) => ({ id: item.id, name: item.name, isBot: Boolean(item.isBot) }))
      : []
  };
}

// --- Utilidades ----------------------------------------------------------

function requireCountdownPhase(room, phases) {
  if (!phases.includes(room.phase)) throw new CountdownGameError("Esta acción no está disponible ahora", 409);
}

function createCountdownPlayer(identity, seatNumber, isBot, now) {
  return {
    id: randomCountdownId(),
    token: isBot ? "" : randomCountdownToken(),
    name: identity.name,
    seatNumber,
    isBot: Boolean(isBot),
    lastSeen: now
  };
}

function touchCountdownRevision(room, now = Date.now()) {
  room.revision = Number(room.revision || 0) + 1;
  room.updatedAt = now;
}

// Fisher-Yates con aleatoriedad criptográfica. Un sort() con Math.random no es uniforme.
export function shuffleCountdownItems(items, randomInt = randomCountdownInt) {
  for (let index = items.length - 1; index > 0; index -= 1) {
    const target = randomInt(index + 1);
    [items[index], items[target]] = [items[target], items[index]];
  }
  return items;
}

function randomCountdownInt(bound) {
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

function clampCountdownInt(value, min, max) {
  const number = Math.trunc(Number(value));
  if (!Number.isFinite(number)) return min;
  return Math.min(max, Math.max(min, number));
}

function cleanCountdownText(value, maxLength) {
  return String(value || "").trim().replace(/\s+/g, " ").slice(0, maxLength);
}

function randomCountdownId() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function randomCountdownToken() {
  return `${randomCountdownId()}${randomCountdownId()}`.replace(/-/g, "");
}
