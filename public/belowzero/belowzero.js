// Controlador de Bajo Cero. app.js solo lo crea y le avisa de entrar/salir de la vista,
// del idioma y del ?belowzero= de la URL; todo lo demás vive en este módulo.
//
// El valor de una carta tapada nunca llega al navegador, ni siquiera el de las propias:
// el servidor lo filtra. Aquí solo se pinta lo que llega.

import * as api from "./belowzero-api.js";
import { createBelowZeroTranslator } from "./belowzero-i18n.js";

const SESSION_PREFIX = "roulogames:belowzero:session:";
const POLL_MS = 1500;
const SNOWFLAKE = "M12 2v20M3.300 7l17.400 10M20.700 7L3.300 17M9 3.500l3 3 3-3M9 20.500l3-3 3 3";

function collectElements() {
  const query = (selector) => document.querySelector(selector);
  return {
    view: query("#belowzeroView"),
    lobby: query("#belowzeroLobby"),
    game: query("#belowzeroGame"),
    choice: query("#belowzeroChoice"),
    chooseCreate: query("#belowzeroChooseCreate"),
    chooseJoin: query("#belowzeroChooseJoin"),
    createForm: query("#belowzeroCreateForm"),
    joinForm: query("#belowzeroJoinForm"),
    createRoomName: query("#belowzeroCreateRoomName"),
    createPlayerName: query("#belowzeroCreatePlayerName"),
    testMode: query("#belowzeroTestMode"),
    botField: query("#belowzeroBotField"),
    botCount: query("#belowzeroBotCount"),
    joinRoomName: query("#belowzeroJoinRoomName"),
    joinPlayerName: query("#belowzeroJoinPlayerName"),
    lobbyMessage: query("#belowzeroLobbyMessage"),
    roomLabel: query("#belowzeroRoomLabel"),
    roundLabel: query("#belowzeroRoundLabel"),
    inviteButton: query("#belowzeroInviteButton"),
    leaveButton: query("#belowzeroLeaveButton"),
    status: query("#belowzeroStatus"),
    panel: query("#belowzeroPanel"),
    table: query("#belowzeroTable"),
    rivals: query("#belowzeroRivals"),
    piles: query("#belowzeroPiles"),
    banner: query("#belowzeroBanner"),
    log: query("#belowzeroLog"),
    skip: query("#belowzeroSkip"),
    cards: query("#belowzeroCards"),
    score: query("#belowzeroScore"),
    dialog: query("#belowzeroRivalDialog"),
    dialogBody: query("#belowzeroRivalBody")
  };
}

export function createBelowZeroController({ getLanguage, showView } = {}) {
  const elements = collectElements();
  if (!elements.view) return { enterView() {}, leaveView() {}, applyLanguage() {}, applyRoomFromUrl() {} };

  const translate = createBelowZeroTranslator(getLanguage || (() => "es"));
  const t = (key, values) => translate(`belowzero.${key}`, values);

  let session = null;
  let state = null;
  let pollTimer = null;
  let active = false;
  let busy = false;
  // Paso intermedio que solo existe en este móvil: "taken" (ha elegido el descarte y
  // falta decir qué carta cambia) o "flip" (descarta la robada y falta destapar una).
  let mode = "";
  let openRivalId = "";
  let lastSignature = "";
  // Cartas que acaban de destaparse o cambiar: se animan una sola vez.
  let freshCells = new Set();
  // Cambia cada vez que la sesión se sustituye. Una respuesta que salió con otra
  // generación se descarta: si no, resucitaría la sesión vieja.
  let generation = 0;

  // --- Sesión ------------------------------------------------------------

  function sessionKey(roomName) {
    return `${SESSION_PREFIX}${String(roomName || "").toLocaleLowerCase()}`;
  }

  function storeSession(value) {
    try {
      localStorage.setItem(sessionKey(value.roomName), JSON.stringify(value));
    } catch {
      // Modo privado o almacenamiento lleno: se juega igual, solo se pierde la reconexión.
    }
  }

  function readSession(roomName) {
    try {
      return JSON.parse(localStorage.getItem(sessionKey(roomName)) || "null");
    } catch {
      return null;
    }
  }

  function clearSession(roomName) {
    try {
      localStorage.removeItem(sessionKey(roomName));
    } catch {
      // Sin almacenamiento no hay nada que limpiar.
    }
  }

  // --- Sondeo ------------------------------------------------------------

  function schedulePoll() {
    clearTimeout(pollTimer);
    if (session && active) pollTimer = setTimeout(pollRoom, POLL_MS);
  }

  async function pollRoom() {
    if (!session || !active) return;
    clearTimeout(pollTimer);
    const requestGeneration = generation;
    try {
      const payload = await api.fetchRoom(session);
      if (requestGeneration !== generation) return;
      if (elements.status.dataset.tone === "offline") setStatus("");
      applyState(payload);
    } catch (error) {
      if (requestGeneration !== generation) return;
      if (error.status === 401 || error.status === 404) {
        dropSession(error.status === 401 ? t("sessionLost") : error.message);
        return;
      }
      // Un fallo de red puntual no debe echar al jugador de la sala.
      setStatus(t("connectionLost"), "offline");
    }
    schedulePoll();
  }

  function dropSession(message) {
    const roomName = session?.roomName || "";
    clearSession(roomName);
    generation += 1;
    session = null;
    state = null;
    closeRival();
    showLobby();
    showForm("join");
    elements.joinRoomName.value = roomName;
    setMessage(message);
  }

  // --- Estado ------------------------------------------------------------

  function applyState(payload) {
    // Un sondeo que salió antes que una jugada puede llegar después: no se retrocede.
    if (state && payload.revision < state.revision) return;
    const previous = state;
    state = payload;
    session = { roomName: payload.roomName, playerId: payload.player.id, token: payload.player.token };
    storeSession(session);
    if (!isMyTurn() || previous?.turnNumber !== state.turnNumber) mode = "";
    freshCells = changedCells(previous, state);
    if (isMyTurn() && previous && previous.turnNumber !== state.turnNumber) navigator.vibrate?.(120);
    // Repintar reemplaza los botones: si se hiciera en cada sondeo, un toque que cae
    // justo en ese instante se perdería. Solo se repinta si algo cambió.
    const signature = JSON.stringify(payload);
    if (signature !== lastSignature) {
      lastSignature = signature;
      render();
    }
    showGame();
    // Al cambiar de pantalla (empieza la ronda, llegan los resultados) se vuelve arriba.
    if (!previous || isTablePhase(previous.phase) !== isTablePhase(state.phase)) alignTop();
  }

  function isTablePhase(phase) {
    return phase === "reveal" || phase === "play";
  }

  // Deja la vista justo debajo de la cabecera fija: si no, taparía el borde de la mesa.
  function alignTop() {
    const header = document.querySelector(".title-bar")?.offsetHeight || 0;
    window.scrollTo(0, Math.max(0, elements.view.getBoundingClientRect().top + window.scrollY - header - 8));
  }

  function changedCells(previous, next) {
    const changed = new Set();
    if (!previous || previous.round !== next.round) return changed;
    next.players.forEach((player) => {
      const before = previous.players.find((item) => item.id === player.id)?.cells || [];
      player.cells.forEach((cell, index) => {
        if (cell?.up && before[index] && (!before[index].up || before[index].v !== cell.v)) changed.add(`${player.id}:${index}`);
      });
    });
    return changed;
  }

  function me() {
    return state.players.find((player) => player.isSelf);
  }

  function nameOf(id) {
    return state.players.find((player) => player.id === id)?.name || "?";
  }

  function isMyTurn() {
    return Boolean(state && state.phase === "play" && state.turnId === state.player.id);
  }

  // --- Pintado -----------------------------------------------------------
  // Todo entra por textContent: los nombres los escriben los jugadores.

  function render() {
    if (!state) return;
    const playing = isTablePhase(state.phase);
    // Repintar no debe robar el foco a quien juega con teclado.
    const focused = elements.game.contains(document.activeElement) ? document.activeElement.dataset : null;
    const focusKey = focused?.belowzeroAction ? [focused.belowzeroAction, focused.id] : null;

    elements.view.dataset.phase = state.phase;
    elements.roomLabel.textContent = state.roomName;
    elements.roundLabel.textContent = state.round ? t("round", { round: state.round }) : "";
    elements.inviteButton.hidden = state.phase !== "lobby" || state.testMode;
    elements.table.hidden = !playing;
    elements.panel.hidden = playing;
    if (playing) renderTable();
    else {
      closeRival();
      if (state.phase === "lobby") renderLobbyPanel();
      else if (state.phase === "round-end") renderRoundEnd();
      else renderFinal();
    }
    if (focusKey) {
      [...elements.game.querySelectorAll("[data-belowzero-action]")]
        .find((button) => button.dataset.belowzeroAction === focusKey[0] && button.dataset.id === focusKey[1])
        ?.focus({ preventScroll: true });
    }
  }

  function renderLobbyPanel() {
    const isHost = state.player.isHost;
    const list = el("ul", "belowzero-players");
    state.players.forEach((player) => {
      const item = el("li", "belowzero-player");
      const label = player.isHost ? "host" : player.isBot ? "bot" : player.connected ? "in" : "offline";
      const side = el("span", "belowzero-player-side");
      side.append(tag(t(label), label));
      if (isHost && !player.isSelf && !state.testMode) side.append(button(t("kick"), "kick", player.id, "small"));
      item.append(el("strong", "", player.name), side);
      list.append(item);
    });
    const limits = el("div", "belowzero-limits");
    limits.setAttribute("role", "group");
    limits.setAttribute("aria-label", t("limitTitle"));
    state.limits.forEach((limit) => {
      const option = button(t(`limit.${limit}`), "limit", String(limit), "option");
      option.setAttribute("aria-pressed", String(limit === state.limit));
      option.disabled = busy || !isHost;
      limits.append(option);
    });
    const children = [
      el("h2", "belowzero-label", t("lobbyPlayers", { count: state.players.length, max: state.maxPlayers })),
      list,
      el("h2", "belowzero-label", t("limitTitle")),
      limits,
      rulesBlock()
    ];
    const enough = state.players.length >= state.minPlayers;
    if (!enough) children.push(el("p", "belowzero-hint", t("needPlayers", { min: state.minPlayers })));
    if (isHost) {
      const start = button(t("start"), "start", "", "primary");
      start.disabled = busy || !enough;
      children.push(start);
    } else if (enough) children.push(el("p", "belowzero-hint", t("waitHost")));
    elements.panel.replaceChildren(...children);
  }

  function rulesBlock() {
    const rules = el("details", "belowzero-rules");
    rules.append(el("summary", "", t("rulesTitle")), el("p", "belowzero-rules-text", t("rules")));
    return rules;
  }

  function renderTable() {
    renderRivals();
    renderPiles();
    renderBanner();
    renderCards();
    if (openRivalId) renderRivalDialog();
  }

  // Los rivales salen en el orden en que van a jugar, empezando por el siguiente a ti.
  function rivalsInOrder() {
    const seat = state.players.findIndex((player) => player.isSelf);
    return [...state.players.slice(seat + 1), ...state.players.slice(0, seat)].filter((player) => player.cells.length);
  }

  function renderRivals() {
    const scroll = elements.rivals.scrollLeft;
    elements.rivals.replaceChildren(...rivalsInOrder().map((player) => {
      const card = button("", "rival", player.id, "rival");
      card.disabled = false;
      card.dataset.turn = String(player.id === state.turnId);
      card.dataset.away = String(!player.connected);
      card.setAttribute("aria-label", t("rivalLabel", { name: player.name, total: player.total }));
      const head = el("span", "belowzero-rival-head");
      head.append(el("strong", "", player.name), el("span", "", String(player.total)));
      card.append(head, miniGrid(player));
      return card;
    }));
    elements.rivals.scrollLeft = scroll;
    // Con muchos jugadores, la tira se mueve sola hasta quien está jugando.
    const current = elements.rivals.querySelector("[data-turn='true']");
    if (current && elements.rivals.scrollWidth > elements.rivals.clientWidth) {
      elements.rivals.scrollLeft = current.offsetLeft - elements.rivals.offsetLeft - 8;
    }
  }

  function miniGrid(player) {
    const grid = el("span", "belowzero-mini");
    player.cells.forEach((cell, index) => grid.append(face(cell, "span", "belowzero-mini-card", `${player.id}:${index}`)));
    return grid;
  }

  function renderPiles() {
    const mine = isMyTurn();
    const holding = mine && state.drawn !== null;
    const choosing = mine && !holding && !mode;

    const deck = button("", "draw", "", "pile");
    deck.classList.add("belowzero-back");
    deck.disabled = busy || !choosing;
    deck.dataset.active = String(choosing);
    deck.setAttribute("aria-label", t("drawLabel", { count: state.deckCount }));
    deck.append(snowflake(), el("span", "", t("deck")));

    const discard = button("", "take", "", "pile");
    discard.disabled = busy || !choosing;
    discard.dataset.active = String(choosing);
    discard.dataset.tone = tone(state.discardTop);
    discard.setAttribute("aria-label", t("takeLabel", { value: format(state.discardTop) }));
    discard.append(el("strong", "", format(state.discardTop)), el("span", "", t("discard")));

    const hand = el("div", "belowzero-hand");
    if (holding || mode === "taken") {
      const held = face({ up: true, v: holding ? state.drawn : state.discardTop }, "span", "belowzero-held");
      const label = mode === "taken" ? "returnDiscard" : mode === "flip" ? "keepDrawn" : "dropDrawn";
      hand.append(held, button(t(label), mode ? "cancel-mode" : "drop", "", "light"));
    } else if (state.someoneHolds) hand.append(el("span", "belowzero-hint", t("handOther", { name: nameOf(state.turnId) })));
    else hand.append(el("span", "belowzero-hint", t("handHint")));
    elements.piles.replaceChildren(deck, discard, hand);
  }

  function renderBanner() {
    const mine = isMyTurn();
    const self = me();
    let text = "";
    let urgent = mine;
    if (!self.cells.length) text = t("say.sitOut");
    else if (state.phase === "reveal") {
      urgent = self.revealsLeft > 0;
      if (self.revealsLeft) text = t(self.revealsLeft === 1 ? "say.revealOne" : "say.reveal");
      else text = t("say.revealWait", { names: state.players.filter((player) => player.revealsLeft && !player.left).map((player) => player.name).join(", ") });
    } else if (mine) {
      if (mode) text = t(`say.${mode}`);
      else if (state.drawn !== null) text = t("say.drawn");
      else text = t(state.closerId ? "say.chooseLast" : "say.choose");
    } else text = t(isNextMe() ? "say.turnNext" : "say.turn", { name: nameOf(state.turnId) });
    elements.banner.dataset.urgent = String(urgent);
    if (elements.banner.textContent !== text) elements.banner.textContent = text;

    const log = eventText();
    elements.log.dataset.big = String(Boolean(state.lastEvent?.cleared || state.lastEvent?.closes));
    if (elements.log.textContent !== log) elements.log.textContent = log;

    const skippable = state.canManage ? state.skippable.filter((id) => id !== state.player.id) : [];
    elements.skip.hidden = !skippable.length;
    elements.skip.replaceChildren();
    if (skippable.length) elements.skip.append(button(t("skip", { names: skippable.map(nameOf).join(", ") }), "skip", "", "secondary"));
  }

  function isNextMe() {
    if (state.closerId === state.player.id) return false;
    const seat = state.players.findIndex((player) => player.id === state.turnId);
    const order = [...state.players.slice(seat + 1), ...state.players.slice(0, seat)].filter((player) => player.cells.length && !player.left);
    return Boolean(order[0]?.isSelf);
  }

  function eventText() {
    const event = state.lastEvent;
    if (!event?.playerId) return "";
    const values = { name: nameOf(event.playerId), value: format(event.value) };
    if (event.closes) return t("event.closes", values);
    if (event.cleared) return t("event.cleared", values);
    if (event.type === "play-start") return t(state.round > 1 ? "event.startCloser" : "event.start", values);
    if (event.type === "place") return t(event.source === "drawn" ? "event.placeDrawn" : "event.placeDiscard", values);
    if (event.type === "flip") return t("event.flip", values);
    if (event.type === "skip") return t("event.skip", values);
    return "";
  }

  function renderCards() {
    const self = me();
    const swapping = isMyTurn() && (mode === "taken" || (state.drawn !== null && mode !== "flip"));
    const flipping = (isMyTurn() && mode === "flip") || (state.phase === "reveal" && self.revealsLeft > 0);
    elements.cards.replaceChildren(...self.cells.map((cell, index) => {
      if (!cell) return face(null, "span", "belowzero-card");
      const card = face(cell, "button", "belowzero-card", `${self.id}:${index}`);
      card.type = "button";
      card.dataset.belowzeroAction = "card";
      card.dataset.id = String(index);
      const usable = swapping || (flipping && !cell.up);
      card.disabled = busy || !usable;
      card.dataset.active = String(usable);
      card.setAttribute("aria-label", t(cell.up ? "card.up" : "card.hidden", { n: index + 1, value: format(cell.v) }));
      return card;
    }));
    elements.score.replaceChildren(scoreItem("total", self.total), scoreItem("visible", self.visible));
  }

  function scoreItem(key, value) {
    const item = el("span", "", `${t(key)}: `);
    item.append(el("strong", "", format(value)));
    return item;
  }

  function renderRivalDialog() {
    const rival = state.players.find((player) => player.id === openRivalId);
    if (!rival) return closeRival();
    const grid = el("div", "belowzero-cards");
    rival.cells.forEach((cell, index) => grid.append(face(cell, "span", "belowzero-card", `${rival.id}:${index}`)));
    const score = el("div", "belowzero-score");
    score.append(scoreItem("total", rival.total), scoreItem("visible", rival.visible));
    elements.dialogBody.replaceChildren(el("h2", "belowzero-title", rival.name), grid, score);
  }

  function renderRoundEnd() {
    const result = state.lastRound;
    const scored = state.players.filter((player) => player.id in result.scores).sort((a, b) => result.scores[a.id] - result.scores[b.id]);
    const best = scored.length ? result.scores[scored[0].id] : 0;
    const winners = scored.filter((player) => result.scores[player.id] === best);
    const closer = nameOf(result.closerId);
    const list = el("ul", "belowzero-results");
    [...scored, ...state.players.filter((player) => player.cells.length && !(player.id in result.scores))].forEach((player) => {
      const row = el("li", "belowzero-result");
      row.dataset.self = String(player.isSelf);
      const who = el("div", "belowzero-result-who");
      who.append(el("strong", "", player.name));
      const doubled = result.doubled && player.id === result.closerId;
      if (doubled) who.append(tag(`${result.scores[player.id] / 2} × 2`, "doubled"));
      const points = el("div", "belowzero-result-points");
      if (player.id in result.scores) {
        const value = result.scores[player.id];
        points.append(el("strong", "", `${value > 0 ? "+" : ""}${format(value)}`), el("span", "", t("rowTotal", { total: format(player.total) })));
      } else points.append(el("span", "", t("noScore")));
      row.append(miniGrid(player), who, points);
      list.append(row);
    });
    const children = [el("p", "belowzero-label", t("roundEnd", { round: result.round }))];
    if (winners.length) children.push(el("h2", "belowzero-title", t(winners.length > 1 ? "roundTied" : "roundWon", { names: names(winners) })));
    if (result.doubled) children.push(el("p", "belowzero-text", t("roundDoubled", { name: closer, points: result.scores[result.closerId] / 2 })));
    else if (result.closerId) children.push(el("p", "belowzero-text", t("roundClosed", { name: closer })));
    children.push(list);
    if (!state.gameOver && result.closerId) children.push(el("p", "belowzero-hint", t("nextStarter", { name: closer })));
    if (state.canManage) children.push(button(t(state.gameOver ? "showFinal" : "nextRound"), "next-round", "", "primary"));
    else children.push(el("p", "belowzero-hint", t("waitHost")));
    elements.panel.replaceChildren(...children);
  }

  function renderFinal() {
    const winners = state.players.filter((player) => state.winners.includes(player.id));
    const points = winners[0]?.total ?? 0;
    const hero = el("div", "belowzero-winner");
    hero.append(
      snowflake(),
      el("h2", "", t(winners.length > 1 ? "tied" : "won", { names: names(winners) })),
      el("p", "", t(state.history.length === 1 ? "wonDetailOne" : "wonDetail", { points: format(points), rounds: state.history.length }))
    );
    const table = el("table", "belowzero-history");
    const headRow = el("tr");
    [t("player"), ...state.history.map((entry) => t("roundShort", { round: entry.round })), t("total")].forEach((label) => {
      const cell = el("th", "", label);
      cell.scope = "col";
      headRow.append(cell);
    });
    const head = el("thead");
    head.append(headRow);
    const body = el("tbody");
    [...state.players].sort((a, b) => Number(a.left) - Number(b.left) || a.total - b.total).forEach((player) => {
      const row = el("tr");
      row.dataset.self = String(player.isSelf);
      const name = el("th", "", player.name);
      name.scope = "row";
      if (player.left) name.append(" ", tag(t("gone"), "offline"));
      row.append(name, ...state.history.map((entry) => el("td", "", player.id in entry.scores ? format(entry.scores[player.id]) : "–")), el("td", "belowzero-history-total", format(player.total)));
      body.append(row);
    });
    table.append(head, body);
    const scroller = el("div", "belowzero-history-scroll");
    scroller.append(table);
    const children = [hero, scroller, el("p", "belowzero-text", t("endedBy", { limit: state.limit }))];
    if (state.player.isHost) children.push(button(t("again"), "again", "", "primary"), button(t("toLobby"), "to-lobby", "", "secondary"));
    else children.push(el("p", "belowzero-hint", t("waitHost")));
    elements.panel.replaceChildren(...children);
  }

  // --- Utilidades de pintado ----------------------------------------------

  function el(tagName, className, text) {
    const element = document.createElement(tagName);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function button(text, actionName, id, kind) {
    const element = el("button", `belowzero-button belowzero-button-${kind}`, text);
    element.type = "button";
    element.dataset.belowzeroAction = actionName;
    element.dataset.id = id;
    element.disabled = busy;
    return element;
  }

  function tag(text, kind) {
    const element = el("span", "belowzero-tag", text);
    element.dataset.kind = kind;
    return element;
  }

  // Una carta: destapada con su color, tapada, o el hueco de una columna retirada.
  function face(cell, tagName, className, key = "") {
    const element = el(tagName, className);
    if (!cell) element.classList.add("belowzero-gap");
    else if (!cell.up) element.classList.add("belowzero-back");
    else {
      element.textContent = format(cell.v);
      element.dataset.tone = tone(cell.v);
      if (freshCells.has(key)) element.classList.add("belowzero-fresh");
    }
    return element;
  }

  function snowflake() {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("class", "belowzero-snowflake");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", SNOWFLAKE);
    svg.append(path);
    return svg;
  }

  function tone(value) {
    if (value < 0) return "ice";
    if (value === 0) return "zero";
    if (value < 5) return "cold";
    return value < 9 ? "warm" : "fire";
  }

  // Signo menos tipográfico: con el guion, "-2" se lee peor en una carta pequeña.
  function format(value) {
    if (value === null || value === undefined) return "";
    return value < 0 ? `−${Math.abs(value)}` : String(value);
  }

  function names(players) {
    return players.map((player) => player.name).join(", ");
  }

  function setMessage(text) {
    elements.lobbyMessage.textContent = text || "";
  }

  function setStatus(text, toneName = "") {
    elements.status.textContent = text || "";
    elements.status.dataset.tone = toneName;
    elements.status.hidden = !text;
  }

  function showLobby() {
    clearTimeout(pollTimer);
    elements.lobby.hidden = false;
    elements.game.hidden = true;
    showForm("");
  }

  function showForm(kind) {
    elements.choice.hidden = Boolean(kind);
    elements.createForm.hidden = kind !== "create";
    elements.joinForm.hidden = kind !== "join";
  }

  function showGame() {
    elements.lobby.hidden = true;
    elements.game.hidden = false;
  }

  function closeRival() {
    openRivalId = "";
    if (elements.dialog.open) elements.dialog.close();
  }

  function setRoomInUrl(roomName) {
    const url = new URL(window.location.href);
    if (roomName) url.searchParams.set("belowzero", roomName);
    else url.searchParams.delete("belowzero");
    window.history.replaceState({}, "", url);
  }

  function applyStaticText() {
    document.querySelectorAll("[data-belowzero-i18n]").forEach((element) => {
      element.textContent = translate(element.dataset.belowzeroI18n);
    });
    document.querySelectorAll("[data-belowzero-i18n-label]").forEach((element) => {
      element.setAttribute("aria-label", translate(element.dataset.belowzeroI18nLabel));
    });
  }

  // --- Acciones ----------------------------------------------------------

  function enterRoom(payload) {
    generation += 1;
    state = null;
    mode = "";
    lastSignature = "";
    setStatus("");
    setMessage("");
    applyState(payload);
    setRoomInUrl(payload.roomName);
    schedulePoll();
  }

  async function restore(roomName) {
    const stored = readSession(roomName);
    if (!stored?.token) return false;
    generation += 1;
    const requestGeneration = generation;
    try {
      const payload = await api.fetchRoom(stored);
      // Si mientras tanto entró en otra sala o salió, esta restauración ya no vale.
      if (requestGeneration === generation) enterRoom(payload);
      return true;
    } catch (error) {
      if (requestGeneration !== generation) return true;
      if (error.status === 401 || error.status === 404) clearSession(roomName);
      return false;
    }
  }

  async function submitLobbyForm(event, runner) {
    event.preventDefault();
    const submit = event.currentTarget.querySelector("[type='submit']");
    if (submit.disabled) return;
    submit.disabled = true;
    try {
      enterRoom(await runner());
    } catch (error) {
      setMessage(error.message);
    } finally {
      submit.disabled = false;
    }
  }

  // Se bloquea antes de la petición: una doble pulsación no llega a salir.
  async function run(request) {
    if (!session || !state || busy) return;
    busy = true;
    freshCells = new Set();
    render();
    const requestGeneration = generation;
    try {
      const payload = await request(session);
      if (requestGeneration !== generation) return;
      setStatus("");
      applyState(payload);
    } catch (error) {
      if (requestGeneration !== generation) return;
      if (error.status === 401) dropSession(t("sessionLost"));
      else {
        setStatus(error.message, "danger");
        // La mesa pudo cambiar mientras tanto: se pide el estado real.
        pollRoom();
      }
    } finally {
      busy = false;
      render();
    }
  }

  function tapCard(index) {
    if (state.phase === "reveal") run((current) => api.revealCard(current, index));
    else if (mode === "flip") run((current) => api.discardCard(current, index));
    else run((current) => api.placeCard(current, mode === "taken" ? "discard" : "drawn", index));
  }

  function setMode(next) {
    mode = next;
    freshCells = new Set();
    render();
  }

  function handleAction(actionName, id) {
    if (actionName === "card") tapCard(Number(id));
    else if (actionName === "draw") run(api.drawCard);
    else if (actionName === "take") setMode("taken");
    else if (actionName === "drop") setMode("flip");
    else if (actionName === "cancel-mode") setMode("");
    else if (actionName === "start") run(api.startGame);
    else if (actionName === "limit") run((current) => api.setLimit(current, Number(id)));
    else if (actionName === "kick") run((current) => api.kickPlayer(current, id));
    else if (actionName === "next-round") run((current) => api.nextRound(current, state.round));
    else if (actionName === "skip") run((current) => api.skipPlayer(current, state.turnNumber));
    else if (actionName === "again") run((current) => api.restartGame(current, true));
    else if (actionName === "to-lobby") run((current) => api.restartGame(current, false));
    else if (actionName === "rival") {
      openRivalId = id;
      renderRivalDialog();
      if (!elements.dialog.open) elements.dialog.showModal();
    }
  }

  function leaveRoom() {
    clearTimeout(pollTimer);
    const current = session;
    if (current) {
      clearSession(current.roomName);
      // Best-effort: si falla, los demás lo verán desconectado por lastSeen.
      api.leaveRoom(current).catch(() => {});
    }
    generation += 1;
    session = null;
    state = null;
    closeRival();
    setStatus("");
    setRoomInUrl("");
    showLobby();
  }

  elements.chooseCreate.addEventListener("click", () => {
    showForm("create");
    elements.createRoomName.focus();
  });
  elements.chooseJoin.addEventListener("click", () => {
    showForm("join");
    elements.joinRoomName.focus();
  });
  elements.view.querySelectorAll("[data-belowzero-back]").forEach((back) => {
    back.addEventListener("click", () => {
      setMessage("");
      showForm("");
    });
  });
  elements.testMode.addEventListener("change", () => {
    elements.botField.hidden = !elements.testMode.checked;
  });
  elements.createForm.addEventListener("submit", (event) => {
    const testMode = elements.testMode.checked;
    submitLobbyForm(event, () => api.createRoom({
      roomName: elements.createRoomName.value.trim(),
      playerName: elements.createPlayerName.value.trim(),
      testMode,
      botCount: testMode ? Number(elements.botCount.value || 3) : 0
    }));
  });
  elements.joinForm.addEventListener("submit", (event) => {
    submitLobbyForm(event, () => api.joinRoom(elements.joinRoomName.value.trim(), elements.joinPlayerName.value.trim()));
  });
  elements.game.addEventListener("click", (event) => {
    const target = event.target.closest("[data-belowzero-action]");
    if (target && !target.disabled) handleAction(target.dataset.belowzeroAction, target.dataset.id || "");
  });
  // Tocar fuera de la ficha del rival también la cierra.
  elements.dialog.addEventListener("click", (event) => {
    if (event.target === elements.dialog || event.target.closest("[data-belowzero-close]")) closeRival();
  });
  elements.dialog.addEventListener("close", () => { openRivalId = ""; });
  elements.leaveButton.addEventListener("click", leaveRoom);
  elements.inviteButton.addEventListener("click", async () => {
    if (!state) return;
    // El enlace de invitación lleva solo el nombre de sala, nunca el token del jugador.
    const url = new URL(window.location.origin);
    url.searchParams.set("belowzero", state.roomName);
    try {
      await navigator.clipboard.writeText(url.toString());
      setStatus(t("inviteCopied"), "ok");
    } catch {
      setStatus(url.toString(), "ok");
    }
  });

  // Al volver de segundo plano o recuperar la red, refresca sin esperar al siguiente ciclo.
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && active && session) pollRoom();
  });
  window.addEventListener("online", () => {
    if (active && session) pollRoom();
  });

  applyStaticText();

  return {
    enterView() {
      active = true;
      applyStaticText();
      if (session) {
        setRoomInUrl(session.roomName);
        showGame();
        pollRoom();
      } else showLobby();
      alignTop();
    },
    leaveView() {
      active = false;
      clearTimeout(pollTimer);
      closeRival();
      // Se conserva la sesión para poder volver a la sala desde el menú.
      setRoomInUrl("");
    },
    applyLanguage() {
      applyStaticText();
      render();
    },
    async applyRoomFromUrl() {
      const roomName = new URLSearchParams(window.location.search).get("belowzero")?.trim();
      if (!roomName) return false;
      showView?.("belowzeroView");
      if (!(await restore(roomName))) {
        showLobby();
        showForm("join");
        elements.joinRoomName.value = roomName;
        setRoomInUrl(roomName);
        elements.joinPlayerName.focus();
      }
      return true;
    }
  };
}
