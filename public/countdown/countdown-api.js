// Capa HTTP de Cuenta Atrás. Es el único sitio del cliente que conoce las rutas.

const BASE = "/api/countdown/rooms";

export class CountdownApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "CountdownApiError";
    this.status = status;
  }
}

async function send(method, url, body) {
  const response = await fetch(url, {
    method,
    // La respuesta es distinta para cada jugador: que el navegador tampoco la reutilice.
    cache: "no-store",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new CountdownApiError(payload.error || "No se pudo completar la acción", response.status);
  return payload;
}

function roomUrl(roomName, suffix = "") {
  return `${BASE}/${encodeURIComponent(roomName)}${suffix}`;
}

// `asPlayerId` solo se usa en salas de prueba: el anfitrión actúa como uno de sus bots.
function action(roomName, session, name, body = {}) {
  return send("POST", roomUrl(roomName, `/${name}`), {
    playerId: session.playerId,
    token: session.token,
    asPlayerId: session.asPlayerId || "",
    ...body
  });
}

export function createRoom({ roomName, playerName, duration, testMode, botCount }) {
  return send("POST", BASE, { roomName, playerName, duration, testMode, botCount });
}

export function joinRoom(roomName, playerName) {
  return send("POST", roomUrl(roomName, "/join"), { playerName });
}

export function fetchRoom(roomName, session) {
  const params = new URLSearchParams({ playerId: session.playerId, token: session.token });
  if (session.asPlayerId) params.set("asPlayerId", session.asPlayerId);
  return send("GET", `${roomUrl(roomName)}?${params}`);
}

export const startGame = (roomName, session) => action(roomName, session, "start");
// basePhase/baseRound: lo que veía el anfitrión; el servidor ignora el avance si ya cambió.
export const nextPhase = (roomName, session, basePhase, baseRound) => action(roomName, session, "next", { basePhase, baseRound });
export const vote = (roomName, session, candidateId) => action(roomName, session, "vote", { candidateId });
export const chooseHostages = (roomName, session, hostageIds) => action(roomName, session, "hostages", { hostageIds });
export const requestShare = (roomName, session, targetId, kind) => action(roomName, session, "share-request", { targetId, kind });
export const respondShare = (roomName, session, shareId, accept) => action(roomName, session, "share-respond", { shareId, accept });
export const gamble = (roomName, session, team) => action(roomName, session, "gamble", { team });
export const kick = (roomName, session, targetId) => action(roomName, session, "kick", { targetId });
export const restart = (roomName, session) => action(roomName, session, "restart");
export const leaveRoom = (roomName, session) => action(roomName, session, "leave", { asPlayerId: "" });
