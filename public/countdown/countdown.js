// Controlador de Cuenta Atrás. app.js solo lo crea y le avisa de entrar/salir de la
// vista, del idioma y del ?countdown= de la URL; todo lo demás vive en este módulo.
//
// Los roles ajenos nunca llegan al navegador salvo que te los hayan enseñado o la
// partida haya terminado: el servidor los filtra. Aquí solo se pinta lo que llega.

import * as api from "./countdown-api.js";
import { createCountdownTranslator } from "./countdown-i18n.js";

const SESSION_PREFIX = "roulogames:countdown:session:";
const POLL_MS = 1500;
const TICK_MS = 250;

function collectElements() {
  const query = (selector) => document.querySelector(selector);
  return {
    view: query("#countdownView"),
    lobby: query("#countdownLobby"),
    game: query("#countdownGame"),
    choice: query("#countdownChoice"),
    chooseCreate: query("#countdownChooseCreate"),
    chooseJoin: query("#countdownChooseJoin"),
    createForm: query("#countdownCreateForm"),
    joinForm: query("#countdownJoinForm"),
    createRoomName: query("#countdownCreateRoomName"),
    createPlayerName: query("#countdownCreatePlayerName"),
    testMode: query("#countdownTestMode"),
    botField: query("#countdownBotField"),
    botCount: query("#countdownBotCount"),
    joinRoomName: query("#countdownJoinRoomName"),
    joinPlayerName: query("#countdownJoinPlayerName"),
    lobbyMessage: query("#countdownLobbyMessage"),
    roomLabel: query("#countdownRoomLabel"),
    phaseLabel: query("#countdownPhaseLabel"),
    timer: query("#countdownTimer"),
    inviteButton: query("#countdownInviteButton"),
    leaveButton: query("#countdownLeaveButton"),
    viewAs: query("#countdownViewAs"),
    viewAsSelect: query("#countdownViewAsSelect"),
    status: query("#countdownStatus"),
    card: query("#countdownCard"),
    phasePanel: query("#countdownPhasePanel"),
    incoming: query("#countdownIncoming"),
    rooms: query("#countdownRooms"),
    knowledge: query("#countdownKnowledge"),
    lobbyPanel: query("#countdownLobbyPanel"),
    result: query("#countdownResult")
  };
}

export function createCountdownController({ getLanguage, showView } = {}) {
  const elements = collectElements();
  if (!elements.view) return { enterView() {}, leaveView() {}, applyLanguage() {}, applyRoomFromUrl() {} };

  const translate = createCountdownTranslator(getLanguage || (() => "es"));

  let session = null;
  let state = null;
  let pollTimer = null;
  let tickTimer = null;
  let active = false;
  let busy = false;
  let cardVisible = false;
  // Diferencia entre el reloj del servidor y el del móvil, para que la cuenta atrás
  // sea la misma en todos aunque el reloj del teléfono vaya adelantado.
  let clockOffset = 0;
  let deadlinePolled = 0;
  let lastSignature = "";
  // Cambia cada vez que la sesión se sustituye (entrar, salir, perderla, cambiar de
  // punto de vista). Cancelar el temporizador no cancela un fetch ya enviado: su
  // respuesta llegaría tarde y resucitaría la sesión vieja. Cada petición recuerda la
  // generación con la que salió y su resultado se descarta si ya no es la actual.
  let generation = 0;

  function nextGeneration() {
    generation += 1;
    return generation;
  }

  // --- Sesión ------------------------------------------------------------

  function sessionKey(roomName) {
    return `${SESSION_PREFIX}${String(roomName || "").toLocaleLowerCase()}`;
  }

  function storeSession(value) {
    try {
      localStorage.setItem(sessionKey(value.roomName), JSON.stringify({ roomName: value.roomName, playerId: value.playerId, token: value.token }));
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

  // --- Sondeo y reloj ----------------------------------------------------

  function schedulePoll() {
    clearTimeout(pollTimer);
    if (!session || !active) return;
    pollTimer = setTimeout(pollRoom, POLL_MS);
  }

  async function pollRoom() {
    if (!session || !active) return;
    clearTimeout(pollTimer);
    const requestGeneration = generation;
    try {
      const payload = await api.fetchRoom(session.roomName, session);
      // La sesión cambió mientras tanto: la sesión nueva lleva su propio sondeo.
      if (requestGeneration !== generation) return;
      applyState(payload);
    } catch (error) {
      if (requestGeneration !== generation) return;
      if (error.status === 401 || error.status === 404) {
        dropSession(error.status === 401 ? translate("countdown.sessionLost") : error.message);
        return;
      }
      // Un fallo de red puntual no debe echar al jugador de la sala.
      setStatus(translate("countdown.connectionLost"), "warn");
    }
    schedulePoll();
  }

  function startTicking() {
    clearInterval(tickTimer);
    tickTimer = setInterval(tick, TICK_MS);
  }

  function remainingMs() {
    if (!state?.phaseEndsAt) return 0;
    return Math.max(0, state.phaseEndsAt - (Date.now() + clockOffset));
  }

  function tick() {
    if (!state || !active) return;
    renderTimer();
    // Al vencer el plazo, se pide la sala en el acto: el servidor avanza la fase al leerla.
    if (state.phaseEndsAt && remainingMs() === 0 && deadlinePolled !== state.phaseEndsAt) {
      deadlinePolled = state.phaseEndsAt;
      pollRoom();
    }
  }

  function dropSession(message) {
    const roomName = session?.roomName || "";
    if (roomName) clearSession(roomName);
    nextGeneration();
    session = null;
    state = null;
    clearInterval(tickTimer);
    showLobby();
    showForm("join");
    if (elements.joinRoomName) elements.joinRoomName.value = roomName;
    setMessage(message);
  }

  // --- Estado ------------------------------------------------------------

  function applyState(payload) {
    const previous = state;
    state = payload;
    clockOffset = Number(payload.serverNow || Date.now()) - Date.now();
    const asPlayerId = session?.asPlayerId && payload.me?.id === session.asPlayerId ? session.asPlayerId : "";
    session = { roomName: payload.roomName, playerId: payload.player.id, token: payload.player.token, asPlayerId };
    storeSession(session);
    if (!previous || previous.me?.id !== payload.me?.id || (previous.phase === "lobby" && payload.phase !== "lobby")) cardVisible = false;
    announceChanges(previous, payload);
    // Repintar reemplaza los botones: si se hiciera en cada sondeo, un toque que
    // cae justo en ese instante se perdería. Solo se repinta si algo cambió; el
    // reloj va aparte, en tick().
    const signature = JSON.stringify({ ...payload, serverNow: 0 });
    if (signature !== lastSignature) {
      lastSignature = signature;
      render();
    }
    showGame();
  }

  function announceChanges(previous, next) {
    const event = next.lastEvent;
    if (!previous || !event || previous.lastEvent?.at === event.at) return;
    if (event.type === "leader-change") {
      const name = next.players.find((player) => player.id === event.playerId)?.name || "";
      setStatus(translate("countdown.event.leader", { room: roomName(event.room), name }), "ok");
    } else if (event.type === "exchange") {
      setStatus(translate("countdown.event.exchange", { round: event.round }), "warn");
      navigator.vibrate?.([200, 100, 200]);
    } else if (event.type === "round-start") {
      setStatus(translate("countdown.event.roundStart", { round: event.round }), "ok");
      navigator.vibrate?.(150);
    } else if (event.type === "game-end" || event.type === "game-start") {
      setStatus("");
    }
  }

  // --- Pintado -----------------------------------------------------------
  // Todo entra por textContent: los nombres los escriben los jugadores.

  function render() {
    if (!state) return;
    const phase = state.phase;
    const inGame = phase !== "lobby";
    elements.view.dataset.phase = phase;
    elements.view.dataset.team = inGame ? state.me.team : "";
    setText(elements.roomLabel, state.roomName);
    setText(elements.phaseLabel, phaseText());
    renderTimer();
    renderViewAs();

    toggle(elements.lobbyPanel, !inGame);
    toggle(elements.card, inGame);
    toggle(elements.rooms, inGame);
    toggle(elements.knowledge, inGame && phase !== "ended");
    toggle(elements.result, phase === "ended");

    if (!inGame) renderLobbyPanel();
    else {
      renderCard();
      renderRooms();
      renderKnowledge();
    }
    renderPhasePanel();
    renderIncoming();
    if (phase === "ended") renderResult();
  }

  function phaseText() {
    if (state.phase === "round") return translate("countdown.phase.round", { round: state.round, total: state.totalRounds });
    return translate(`countdown.phase.${state.phase}`);
  }

  function renderTimer() {
    if (!elements.timer) return;
    const showTimer = Boolean(state?.phaseEndsAt) && ["round", "intermission", "gamble"].includes(state.phase);
    toggle(elements.timer, showTimer);
    if (!showTimer) return;
    const total = Math.ceil(remainingMs() / 1000);
    const minutes = Math.floor(total / 60);
    const seconds = String(total % 60).padStart(2, "0");
    elements.timer.textContent = `${minutes}:${seconds}`;
    elements.timer.dataset.urgent = String(state.phase === "round" && total <= 15);
  }

  function renderViewAs() {
    const options = state.viewAs || [];
    toggle(elements.viewAs, options.length > 0);
    const select = elements.viewAsSelect;
    if (!select || !options.length) return;
    const current = state.me.id;
    const signature = options.map((item) => `${item.id}:${item.name}`).join("|");
    if (select.dataset.signature !== signature) {
      select.replaceChildren(...options.map((item) => {
        const option = document.createElement("option");
        option.value = item.id;
        option.textContent = item.isBot ? item.name : `${item.name} (${translate("countdown.you")})`;
        return option;
      }));
      select.dataset.signature = signature;
    }
    select.value = current;
  }

  function renderLobbyPanel() {
    const panel = elements.lobbyPanel;
    if (!panel) return;
    const isHost = state.player.isHost;
    const title = el("h2", "countdown-panel-title", translate("countdown.lobbyPlayers", { count: state.players.length, max: state.maxPlayers }));
    const list = el("ul", "countdown-player-list");
    state.players.forEach((player) => {
      const item = el("li", "countdown-player");
      item.append(playerHead(player));
      if (isHost && !player.isSelf && !state.testMode) item.append(actionButton(translate("countdown.kick"), "kick", player.id, "ghost"));
      list.append(item);
    });
    const hint = el("p", "countdown-hint", state.players.length < state.minPlayers
      ? translate("countdown.needPlayers", { min: state.minPlayers })
      : translate(isHost ? "countdown.lobbyHint" : "countdown.waitHost"));
    const rules = el("details", "countdown-rules");
    rules.append(el("summary", "", translate("countdown.rulesTitle")), el("p", "countdown-rules-text", translate("countdown.rules")));
    panel.replaceChildren(title, list, hint, rules);
  }

  function renderCard() {
    const card = elements.card;
    if (!card) return;
    const me = state.me;
    card.dataset.team = cardVisible ? me.team : "";
    card.dataset.visible = String(cardVisible);
    const children = [];
    if (cardVisible) {
      children.push(
        el("span", "countdown-card-team", translate(`countdown.team.${me.team}`)),
        el("strong", "countdown-card-role", translate(`countdown.role.${me.role}`)),
        el("p", "countdown-card-goal", translate(`countdown.goal.${me.role}`))
      );
    } else {
      children.push(el("strong", "countdown-card-role", translate("countdown.cardHidden")));
    }
    const footer = el("div", "countdown-card-footer");
    footer.append(el("span", "countdown-card-room", translate("countdown.yourRoom", { room: roomName(me.room) })));
    if (me.isLeader) footer.append(badge(`👑 ${translate("countdown.youAreLeader")}`, "leader"));
    children.push(footer, actionButton(translate(cardVisible ? "countdown.hideCard" : "countdown.showCard"), "toggle-card", "", "ghost"));
    card.replaceChildren(...children);
  }

  function renderPhasePanel() {
    const panel = elements.phasePanel;
    if (!panel) return;
    const isHost = state.player.isHost;
    const children = [];
    const actions = el("div", "countdown-actions");

    if (state.phase === "lobby") {
      if (isHost) {
        const start = actionButton(translate("countdown.start"), "start", "", "primary");
        start.disabled = busy || state.players.length < state.minPlayers;
        actions.append(start);
      }
    } else if (state.phase === "intermission") {
      if (!state.lastExchange) {
        children.push(el("p", "countdown-phase-text", translate("countdown.intermission.first", { room: roomName(state.me.room) })));
      } else {
        children.push(el("p", "countdown-phase-text", translate("countdown.intermission.next", { round: state.round + 1 })));
        children.push(exchangeList(state.lastExchange));
      }
      if (isHost) actions.append(actionButton(translate("countdown.startRound", { round: state.round + 1 }), "next", "", "primary"));
    } else if (state.phase === "round") {
      children.push(el("p", "countdown-phase-text", translate("countdown.round.text")));
      children.push(hostageInfo());
      if (isHost) actions.append(actionButton(translate("countdown.endRound"), "next", "", "ghost"));
    } else if (state.phase === "gamble") {
      if (state.lastExchange) children.push(exchangeList(state.lastExchange));
      if (state.me.role === "gambler") {
        children.push(el("p", "countdown-phase-text", translate("countdown.gamble.mine")));
        actions.append(
          actionButton(translate("countdown.gamble.blue"), "gamble", "blue", "blue"),
          actionButton(translate("countdown.gamble.red"), "gamble", "red", "red")
        );
      } else {
        children.push(el("p", "countdown-phase-text", translate("countdown.gamble.wait")));
      }
      if (isHost) actions.append(actionButton(translate("countdown.revealNow"), "next", "", "ghost"));
    } else if (state.phase === "ended") {
      if (isHost) actions.append(actionButton(translate("countdown.restart"), "restart", "", "primary"));
      else children.push(el("p", "countdown-hint", translate("countdown.waitHost")));
    }
    if (actions.childElementCount) children.push(actions);
    panel.replaceChildren(...children);
    toggle(panel, children.length > 0);
  }

  function hostageInfo() {
    const me = state.me;
    const needed = state.hostagesNeeded;
    if (me.isLeader) {
      return el("p", "countdown-hostage-info", translate("countdown.hostagePick", { count: needed, picked: me.roomHostages.length }));
    }
    if (!me.roomHostages.length) return el("p", "countdown-hint", translate("countdown.hostageNone"));
    return el("p", "countdown-hostage-info", translate("countdown.hostageAnnounced", { names: namesOf(me.roomHostages) }));
  }

  function exchangeList(exchange) {
    const list = el("ul", "countdown-exchange");
    if (exchange.fromA.length) list.append(el("li", "", translate("countdown.moved", { names: namesOf(exchange.fromA), room: roomName("B") })));
    if (exchange.fromB.length) list.append(el("li", "", translate("countdown.moved", { names: namesOf(exchange.fromB), room: roomName("A") })));
    return list;
  }

  function renderIncoming() {
    const panel = elements.incoming;
    if (!panel) return;
    const requests = state.phase === "round" ? state.me.incoming : [];
    toggle(panel, requests.length > 0);
    if (!requests.length) return panel.replaceChildren();
    const list = el("ul", "countdown-request-list");
    requests.forEach((request) => {
      const item = el("li", "countdown-request");
      item.append(el("span", "", translate(`countdown.incoming.${request.kind}`, { name: request.name })));
      const actions = el("div", "countdown-actions");
      actions.append(
        actionButton(translate("countdown.accept"), "accept", request.id, "primary"),
        actionButton(translate("countdown.reject"), "reject", request.id, "ghost")
      );
      item.append(actions);
      list.append(item);
    });
    panel.replaceChildren(el("h2", "countdown-panel-title", translate("countdown.incomingTitle")), list);
  }

  function renderRooms() {
    const container = elements.rooms;
    if (!container) return;
    const myRoom = state.me.room;
    const otherRoom = myRoom === "A" ? "B" : "A";
    container.replaceChildren(
      roomPanel(myRoom, true),
      roomPanel(otherRoom, false)
    );
  }

  function roomPanel(roomId, isMine) {
    const section = el("section", "countdown-room-panel");
    section.dataset.mine = String(isMine);
    section.append(el("h2", "countdown-panel-title", translate(isMine ? "countdown.yourRoom" : "countdown.otherRoom", { room: roomName(roomId) })));
    const list = el("ul", "countdown-player-list");
    const canAct = isMine && ["round", "intermission"].includes(state.phase);
    const canShare = isMine && state.phase === "round";
    const pickHostages = isMine && state.phase === "round" && state.me.isLeader;
    state.players.filter((player) => player.room === roomId).forEach((player) => {
      const item = el("li", "countdown-player");
      item.dataset.self = String(player.isSelf);
      if (isMine && state.me.roomHostages.includes(player.id)) item.dataset.hostage = "true";
      item.append(playerHead(player, isMine));
      if (canAct && !player.isSelf) {
        const actions = el("div", "countdown-player-actions");
        const voted = state.me.vote === player.id;
        actions.append(actionButton(translate(voted ? "countdown.unvote" : "countdown.vote"), "vote", voted ? "" : player.id, voted ? "active" : "ghost"));
        if (canShare) {
          const pending = state.me.outgoing.find((share) => share.toId === player.id);
          const color = actionButton(pending?.kind === "color" ? translate("countdown.asked") : translate("countdown.askColor"), "color", player.id, "ghost");
          const card = actionButton(pending?.kind === "card" ? translate("countdown.asked") : translate("countdown.askCard"), "card", player.id, "ghost");
          if (pending) (pending.kind === "color" ? color : card).disabled = true;
          actions.append(color, card);
        }
        if (pickHostages && !player.isLeader) {
          const chosen = state.me.roomHostages.includes(player.id);
          actions.append(actionButton(`${chosen ? "✓ " : ""}${translate("countdown.hostageMark")}`, "hostage", player.id, chosen ? "active" : "ghost"));
        }
        item.append(actions);
      } else if (canAct && player.isSelf && state.me.vote === player.id) {
        const actions = el("div", "countdown-player-actions");
        actions.append(actionButton(translate("countdown.unvote"), "vote", "", "active"));
        item.append(actions);
      } else if (canAct && player.isSelf) {
        const actions = el("div", "countdown-player-actions");
        actions.append(actionButton(translate("countdown.vote"), "vote", player.id, "ghost"));
        item.append(actions);
      }
      list.append(item);
    });
    section.append(list);
    return section;
  }

  function playerHead(player, showVotes = false) {
    const head = el("div", "countdown-player-head");
    const dot = el("span", "countdown-player-dot");
    dot.dataset.connected = String(player.connected);
    dot.setAttribute("aria-hidden", "true");
    head.append(dot, el("span", "countdown-player-name", player.name));
    if (player.isLeader) head.append(badge(`👑 ${translate("countdown.leader")}`, "leader"));
    if (player.isSelf) head.append(badge(translate("countdown.you"), "self"));
    if (player.isHost) head.append(badge(translate("countdown.host"), "host"));
    if (player.isBot) head.append(badge(translate("countdown.bot"), "bot"));
    if (!player.connected) head.append(badge(translate("countdown.offline"), "offline"));
    if (showVotes && player.votes) head.append(badge(`🗳 ${translate("countdown.votes", { count: player.votes })}`, "votes"));
    if (showVotes && state.me.roomHostages.includes(player.id)) head.append(badge(translate("countdown.hostage"), "hostage"));
    if (player.known && (!player.isSelf || state.phase === "ended")) {
      const known = badge(player.known.role ? translate(`countdown.role.${player.known.role}`) : translate(`countdown.team.${player.known.team}`), "known");
      known.dataset.team = player.known.team;
      head.append(known);
    }
    return head;
  }

  function renderKnowledge() {
    const panel = elements.knowledge;
    if (!panel) return;
    const reveals = state.me.reveals || [];
    const children = [el("h2", "countdown-panel-title", translate("countdown.knowledgeTitle"))];
    if (!reveals.length) children.push(el("p", "countdown-hint", translate("countdown.knowledgeEmpty")));
    else {
      const list = el("ul", "countdown-knowledge-list");
      reveals.slice().reverse().forEach((reveal) => {
        const text = reveal.kind === "card"
          ? translate("countdown.knows.card", { name: reveal.name, role: translate(`countdown.role.${reveal.role}`) })
          : translate("countdown.knows.color", { name: reveal.name, team: translate(`countdown.team.${reveal.team}`) });
        const item = el("li", "", text);
        item.dataset.team = reveal.team;
        list.append(item);
      });
      children.push(list);
    }
    panel.replaceChildren(...children);
  }

  function renderResult() {
    const panel = elements.result;
    const result = state.result;
    if (!panel || !result) return;
    panel.dataset.winner = result.winner;
    const children = [el("h2", "countdown-result-title", translate(`countdown.result.${result.winner}`))];
    children.push(el("p", "", result.sameRoom
      ? translate("countdown.result.same", { room: roomName(result.presidentRoom) })
      : translate("countdown.result.apart", { presidentRoom: roomName(result.presidentRoom), bomberRoom: roomName(result.bomberRoom) })));
    if (state.players.some((player) => player.known?.role === "gambler")) {
      const key = !result.gamble ? "gamblerNone" : result.gamblerWon ? "gamblerWon" : "gamblerLost";
      children.push(el("p", "", translate(`countdown.result.${key}`)));
    }
    const me = state.me;
    const won = me.role === "gambler" ? result.gamblerWon : me.team === result.winner;
    const mine = el("p", "countdown-result-mine", translate(won ? "countdown.result.you.win" : "countdown.result.you.lose"));
    mine.dataset.won = String(won);
    children.push(mine);
    panel.replaceChildren(...children);
  }

  // --- Utilidades de pintado ----------------------------------------------

  function el(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function badge(text, kind) {
    const element = el("span", "countdown-badge", text);
    element.dataset.kind = kind;
    return element;
  }

  function actionButton(text, actionName, id = "", tone = "ghost") {
    const button = el("button", `countdown-button countdown-button-${tone}`, text);
    button.type = "button";
    button.dataset.countdownAction = actionName;
    button.dataset.id = id;
    if (busy && actionName !== "toggle-card") button.disabled = true;
    return button;
  }

  function roomName(roomId) {
    return roomId === "B" ? translate("countdown.roomB") : translate("countdown.roomA");
  }

  function namesOf(ids) {
    return ids.map((id) => state.players.find((player) => player.id === id)?.name || "?").join(", ");
  }

  function toggle(element, visible) {
    if (element) element.hidden = !visible;
  }

  function setText(element, text) {
    if (element) element.textContent = text;
  }

  function setMessage(text) {
    setText(elements.lobbyMessage, text || "");
  }

  function setStatus(text, tone = "") {
    if (!elements.status) return;
    elements.status.textContent = text || "";
    elements.status.dataset.tone = tone;
    elements.status.hidden = !text;
  }

  function showLobby() {
    clearTimeout(pollTimer);
    if (elements.lobby) elements.lobby.hidden = false;
    if (elements.game) elements.game.hidden = true;
    showForm("");
  }

  function showForm(kind) {
    if (elements.choice) elements.choice.hidden = Boolean(kind);
    if (elements.createForm) elements.createForm.hidden = kind !== "create";
    if (elements.joinForm) elements.joinForm.hidden = kind !== "join";
  }

  function showGame() {
    if (elements.lobby) elements.lobby.hidden = true;
    if (elements.game) elements.game.hidden = false;
  }

  function setRoomInUrl(roomName) {
    const url = new URL(window.location.href);
    if (roomName) url.searchParams.set("countdown", roomName);
    else url.searchParams.delete("countdown");
    window.history.replaceState({}, "", url);
  }

  function applyStaticText() {
    document.querySelectorAll("[data-countdown-i18n]").forEach((element) => {
      element.textContent = translate(element.dataset.countdownI18n);
    });
    document.querySelectorAll("[data-countdown-i18n-placeholder]").forEach((element) => {
      element.placeholder = translate(element.dataset.countdownI18nPlaceholder);
    });
  }

  // --- Acciones ----------------------------------------------------------

  function enterRoom(payload) {
    nextGeneration();
    state = null;
    setStatus("");
    applyState(payload);
    setRoomInUrl(payload.roomName);
    setMessage("");
    startTicking();
    schedulePoll();
  }

  async function restore(roomName) {
    const stored = readSession(roomName);
    if (!stored?.token) return false;
    const requestGeneration = nextGeneration();
    try {
      session = stored;
      const payload = await api.fetchRoom(roomName, stored);
      // Si mientras tanto entró en otra sala o salió, esta restauración ya no vale.
      if (requestGeneration !== generation) return true;
      enterRoom(payload);
      return true;
    } catch {
      if (requestGeneration !== generation) return true;
      session = null;
      clearSession(roomName);
      return false;
    }
  }

  async function submitLobbyForm(event, runner) {
    event.preventDefault();
    const submit = event.currentTarget.querySelector("[type='submit']");
    if (submit?.disabled) return;
    if (submit) submit.disabled = true;
    try {
      enterRoom(await runner());
    } catch (error) {
      setMessage(error.message);
    } finally {
      if (submit) submit.disabled = false;
    }
  }

  // Ejecuta una acción del juego. Se bloquea antes de la petición: una doble
  // pulsación no llega a salir.
  async function run(request) {
    if (!session || !state || busy) return;
    busy = true;
    render();
    const requestGeneration = generation;
    try {
      const payload = await request();
      if (requestGeneration !== generation) return;
      applyState(payload);
    } catch (error) {
      if (requestGeneration !== generation) return;
      if (error.status === 401) {
        dropSession(translate("countdown.sessionLost"));
        return;
      }
      setStatus(error.message, "danger");
    } finally {
      busy = false;
      render();
    }
  }

  function handleAction(actionName, id) {
    const room = session?.roomName;
    if (actionName === "toggle-card") {
      cardVisible = !cardVisible;
      render();
      return;
    }
    if (actionName === "start") run(() => api.startGame(room, session));
    else if (actionName === "next") run(() => api.nextPhase(room, session, state.phase, state.round));
    else if (actionName === "restart") run(() => api.restart(room, session));
    else if (actionName === "kick") run(() => api.kick(room, session, id));
    else if (actionName === "vote") run(() => api.vote(room, session, id));
    else if (actionName === "color" || actionName === "card") run(() => api.requestShare(room, session, id, actionName));
    else if (actionName === "accept") run(() => api.respondShare(room, session, id, true));
    else if (actionName === "reject") run(() => api.respondShare(room, session, id, false));
    else if (actionName === "gamble") run(() => api.gamble(room, session, id));
    else if (actionName === "hostage") {
      const needed = state.hostagesNeeded;
      let next = state.me.roomHostages.includes(id)
        ? state.me.roomHostages.filter((item) => item !== id)
        : [...state.me.roomHostages, id];
      // Con el cupo lleno, el más antiguo deja sitio al nuevo.
      if (next.length > needed) next = next.slice(next.length - needed);
      run(() => api.chooseHostages(room, session, next));
    }
  }

  function leaveRoom() {
    clearTimeout(pollTimer);
    clearInterval(tickTimer);
    const current = session;
    if (current) {
      clearSession(current.roomName);
      // Best-effort: si falla, los demás lo verán desconectado por lastSeen.
      api.leaveRoom(current.roomName, current).catch(() => {});
    }
    nextGeneration();
    session = null;
    state = null;
    setStatus("");
    setRoomInUrl("");
    showLobby();
  }

  elements.chooseCreate?.addEventListener("click", () => {
    showForm("create");
    elements.createRoomName?.focus();
  });
  elements.chooseJoin?.addEventListener("click", () => {
    showForm("join");
    elements.joinRoomName?.focus();
  });
  elements.view.querySelectorAll("[data-countdown-back]").forEach((button) => {
    button.addEventListener("click", () => {
      setMessage("");
      showForm("");
    });
  });
  elements.testMode?.addEventListener("change", () => {
    toggle(elements.botField, elements.testMode.checked);
  });

  elements.createForm?.addEventListener("submit", (event) => {
    const duration = elements.createForm.querySelector("input[name='countdownDuration']:checked")?.value || "normal";
    const testMode = Boolean(elements.testMode?.checked);
    submitLobbyForm(event, () => api.createRoom({
      roomName: elements.createRoomName.value.trim(),
      playerName: elements.createPlayerName.value.trim(),
      duration,
      testMode,
      botCount: testMode ? Number(elements.botCount?.value || 7) : 0
    }));
  });

  elements.joinForm?.addEventListener("submit", (event) => {
    submitLobbyForm(event, () => api.joinRoom(elements.joinRoomName.value.trim(), elements.joinPlayerName.value.trim()));
  });

  elements.game?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-countdown-action]");
    if (!button || button.disabled) return;
    handleAction(button.dataset.countdownAction, button.dataset.id || "");
  });

  elements.viewAsSelect?.addEventListener("change", () => {
    if (!session || !state) return;
    const target = elements.viewAsSelect.value;
    // Un sondeo en vuelo del punto de vista anterior devolvería al jugador antiguo.
    nextGeneration();
    session = { ...session, asPlayerId: target === state.player.id ? "" : target };
    cardVisible = false;
    pollRoom();
  });

  elements.leaveButton?.addEventListener("click", leaveRoom);

  elements.inviteButton?.addEventListener("click", async () => {
    if (!state?.roomName) return;
    const url = new URL(window.location.origin);
    // El enlace de invitación lleva solo el nombre de sala, nunca el token del jugador.
    url.searchParams.set("countdown", state.roomName);
    try {
      await navigator.clipboard.writeText(url.toString());
      setStatus(translate("countdown.inviteCopied"), "ok");
    } catch {
      setStatus(url.toString());
    }
  });

  // Al volver de segundo plano o recuperar la red, refresca en vez de esperar al siguiente ciclo.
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
        startTicking();
        pollRoom();
      } else {
        showLobby();
      }
    },
    leaveView() {
      active = false;
      clearTimeout(pollTimer);
      clearInterval(tickTimer);
      // Se conserva la sesión para poder volver a la sala desde el menú.
      setRoomInUrl("");
    },
    applyLanguage() {
      applyStaticText();
      if (elements.viewAsSelect) elements.viewAsSelect.dataset.signature = "";
      render();
    },
    async applyRoomFromUrl() {
      const roomName = new URLSearchParams(window.location.search).get("countdown")?.trim();
      if (!roomName) return false;
      showView?.("countdownView");
      active = true;
      if (!(await restore(roomName))) {
        showLobby();
        showForm("join");
        if (elements.joinRoomName) elements.joinRoomName.value = roomName;
        setRoomInUrl(roomName);
        elements.joinPlayerName?.focus();
      }
      return true;
    }
  };
}
