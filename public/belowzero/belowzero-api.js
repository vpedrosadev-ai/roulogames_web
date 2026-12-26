// Capa HTTP de Bajo Cero. Es el único sitio del cliente que conoce las rutas.

const BASE = "/api/belowzero/rooms";

export class BelowZeroApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "BelowZeroApiError";
    this.status = status;
  }
}

async function send(method, url, body) {
  const response = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new BelowZeroApiError(payload.error || "No se pudo completar la acción", response.status);
  return payload;
}

function roomUrl(roomName, suffix = "") {
  return `${BASE}/${encodeURIComponent(roomName)}${suffix}`;
}

// Identifica cada pulsación: si la petición llega dos veces, el servidor juega una.
function newActionId() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function action(session, name, body = {}) {
  return send("POST", roomUrl(session.roomName, `/${name}`), {
    playerId: session.playerId,
    token: session.token,
    actionId: newActionId(),
    ...body
  });
}

export const createRoom = (options) => send("POST", BASE, options);
export const joinRoom = (roomName, playerName) => send("POST", roomUrl(roomName, "/join"), { playerName });
export const fetchRoom = (session) => send("GET", `${roomUrl(session.roomName)}?${new URLSearchParams({ playerId: session.playerId, token: session.token })}`);
export const setLimit = (session, limit) => action(session, "limit", { limit });
export const startGame = (session) => action(session, "start");
export const revealCard = (session, index) => action(session, "reveal", { index });
export const drawCard = (session) => action(session, "draw");
export const placeCard = (session, source, index) => action(session, "place", { source, index });
export const discardCard = (session, index) => action(session, "discard", { index });
export const nextRound = (session, baseRound) => action(session, "next-round", { baseRound });
export const skipPlayer = (session, baseTurn) => action(session, "skip", { baseTurn });
export const kickPlayer = (session, targetId) => action(session, "kick", { targetId });
export const restartGame = (session, again) => action(session, "restart", { again });
export const leaveRoom = (session) => action(session, "leave");
