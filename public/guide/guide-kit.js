// Piezas comunes de las guías interactivas: textos en tres idiomas, creación de DOM y
// las escenas que se repiten entre juegos (cartas que se giran, votaciones, tablas por
// número de jugadores, test final). Cada juego vive en public/guide/games/.
//
// Nada de este archivo toca el DOM al importarse: tests/guide.test.js lo carga en Node.

export const GUIDE_LANGUAGES = ["es", "ca", "en"];

// Un texto en los tres idiomas. Falla al cargar si falta alguno, para que una guía a
// medio traducir no llegue a producción.
export function T(es, ca, en) {
  if (![es, ca, en].every((text) => typeof text === "string" && text.trim())) {
    throw new Error(`Guía: falta una traducción en "${es || ca || en}"`);
  }
  return Object.freeze({ es, ca, en });
}

export function translateGuide(text, language, vars = {}) {
  const raw = typeof text === "object" && text ? text[language] || text.es : String(text ?? "");
  return raw.replace(/\{(\w+)\}/g, (match, key) => (key in vars ? String(vars[key]) : match));
}

// h("div", { class, text, key, onclick, style, ...atributos }, ...hijos)
export function h(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  Object.entries(props || {}).forEach(([name, value]) => {
    if (value === undefined || value === null || value === false) return;
    if (name === "class") node.className = value;
    else if (name === "text") node.textContent = value;
    else if (name === "key") node.dataset.key = value;
    else if (name === "style") Object.entries(value).forEach(([prop, item]) => node.style.setProperty(prop, String(item)));
    else if (name.startsWith("on")) node.addEventListener(name.slice(2), value);
    else node.setAttribute(name, value === true ? "" : String(value));
  });
  node.append(...children.flat().filter((child) => child !== null && child !== undefined && child !== false));
  return node;
}

// Escena con estado. render(state, set) devuelve { nodes, say, tone }. El mensaje va en
// un nodo que no se sustituye, para que los lectores de pantalla anuncien los cambios.
export function scene(initial, render) {
  const stage = h("div", { class: "guide-stage" });
  const say = h("p", { class: "guide-say", role: "status" });
  const fresh = () => (typeof initial === "function" ? initial() : { ...initial });
  let state = fresh();
  const set = (patch) => {
    state = { ...state, ...(typeof patch === "function" ? patch(state) : patch) };
    draw();
  };
  const reset = () => {
    state = fresh();
    draw();
  };
  function draw() {
    // Redibujar quita el foco del botón pulsado: se recupera por data-key.
    const focused = document.activeElement?.dataset?.key;
    const view = render(state, set, reset);
    stage.replaceChildren(...[view.nodes].flat().filter(Boolean));
    say.textContent = view.say || "";
    say.dataset.tone = view.tone || "info";
    if (!focused) return;
    const target = [...stage.querySelectorAll("[data-key]")].find((node) => node.dataset.key === focused);
    if (target && !target.disabled) target.focus({ preventScroll: true });
  }
  draw();
  return h("div", { class: "guide-scene" }, stage, say);
}

export function button(text, onclick, { key = text, kind = "", pressed, disabled = false } = {}) {
  return h("button", {
    type: "button",
    class: `guide-button ${kind ? `is-${kind}` : ""}`,
    key,
    disabled,
    "aria-pressed": pressed === undefined ? undefined : String(Boolean(pressed)),
    onclick
  }, text);
}

export function row(...children) {
  return h("div", { class: "guide-row" }, ...children);
}

// Ficha de jugador. Con onclick es un botón; sin él, solo se muestra.
export function person({ emoji, name, note = "", tone = "", badge = "", out = false, selected, onclick, disabled = false, key = name }) {
  return h(onclick ? "button" : "div", {
    type: onclick ? "button" : undefined,
    class: `guide-person ${tone ? `tone-${tone}` : ""} ${out ? "is-out" : ""}`,
    key: onclick ? key : undefined,
    disabled: onclick ? disabled : undefined,
    "aria-pressed": onclick && selected !== undefined ? String(Boolean(selected)) : undefined,
    onclick
  },
  badge ? h("span", { class: "guide-badge", text: badge }) : null,
  h("span", { class: "guide-person-face", "aria-hidden": "true" }, emoji),
  h("strong", { text: name }),
  note ? h("small", { text: note }) : null);
}

export function people(...children) {
  return h("div", { class: "guide-people" }, ...children);
}

export function playingCard(value, { tone = "", down = false, onclick, disabled, key, label, gone = false } = {}) {
  return h(onclick ? "button" : "span", {
    type: onclick ? "button" : undefined,
    class: `guide-card ${tone ? `tone-${tone}` : ""} ${down ? "is-down" : ""} ${gone ? "is-gone" : ""}`,
    key,
    disabled: onclick ? disabled : undefined,
    "aria-label": label,
    onclick
  }, down || gone ? "" : String(value));
}

// --- Escenas reutilizables ------------------------------------------------------

const UI = {
  tapCards: T("Toca cada carta para girarla.", "Toca cada carta per girar-la.", "Tap each card to flip it."),
  allSeen: T("¡Ya las conoces todas!", "Ja les coneixes totes!", "You know them all now!"),
  seen: T("Has visto {count} de {total}.", "N'has vist {count} de {total}.", "You have seen {count} of {total}."),
  reset: T("↺ Repetir", "↺ Repetir", "↺ Restart"),
  next: T("Siguiente pregunta", "Pregunta següent", "Next question"),
  right: T("¡Correcto!", "Correcte!", "Correct!"),
  wrong: T("No exactamente.", "No exactament.", "Not quite."),
  quizCount: T("Pregunta {current} de {total}", "Pregunta {current} de {total}", "Question {current} of {total}"),
  quizEnd: T("{score} de {total} aciertos", "{score} de {total} encerts", "{score} of {total} right"),
  quizPerfect: T("Listo para jugar. ¡A por ellos!", "A punt per jugar. Som-hi!", "You are ready to play. Go get them!"),
  quizRetry: T("Repasa los pasos que te hayan fallado y vuelve a probar.", "Repassa els passos que t'hagin fallat i torna-ho a provar.", "Review the steps you missed and try again."),
  tapVote: T("Toca a alguien para darle un voto. Ahora vota {name}.", "Toca algú per donar-li un vot. Ara vota {name}.", "Tap someone to give them a vote. {name} votes now."),
  votes: T("{count} votos", "{count} vots", "{count} votes")
};

export function resetButton(ctx, reset) {
  return button(ctx.t(UI.reset), reset, { key: "reset", kind: "quiet" });
}

// Cartas que se giran: [{ icon, title, text, tone }]. `icon` puede ser un nodo.
export function flipCards(ctx, cards) {
  return scene({ open: [] }, (state, set) => ({
    nodes: h("div", { class: "guide-flips" }, cards.map((card, index) => {
      const open = state.open.includes(index);
      return h("button", {
        type: "button",
        class: `guide-flip ${card.tone ? `tone-${card.tone}` : ""} ${open ? "is-open" : ""}`,
        key: `flip-${index}`,
        "aria-expanded": String(open),
        onclick: () => set({ open: open ? state.open.filter((item) => item !== index) : [...state.open, index] })
      },
      h("span", { class: "guide-flip-icon", "aria-hidden": "true" }, typeof card.icon === "function" ? card.icon() : card.icon),
      h("strong", { text: ctx.t(card.title) }),
      open ? h("span", { class: "guide-flip-text", text: ctx.t(card.text) }) : null);
    })),
    say: !state.open.length ? ctx.t(UI.tapCards)
      : state.open.length === cards.length ? ctx.t(UI.allSeen)
        : ctx.t(UI.seen, { count: state.open.length, total: cards.length }),
    tone: state.open.length === cards.length ? "good" : "info"
  }));
}

// Pestañas con consejos u opciones: [{ icon, label, points: [T] }]
export function tabs(ctx, items) {
  return scene({ current: 0 }, (state, set) => ({
    nodes: [
      h("div", { class: "guide-tabs" }, items.map((item, index) => button(
        `${item.icon} ${ctx.t(item.label)}`,
        () => set({ current: index }),
        { key: `tab-${index}`, kind: "tab", pressed: index === state.current }
      ))),
      h("ul", { class: "guide-points" }, items[state.current].points.map((point) => h("li", { text: ctx.t(point) })))
    ]
  }));
}

// Tabla que depende de un número (casi siempre, cuántos sois). El deslizador no se
// redibuja, porque hacerlo a mitad de arrastre lo soltaría.
export function lookup(ctx, { label, min, max, value, rows, say }) {
  const output = h("div", { class: "guide-facts" });
  const count = h("output", { class: "guide-range-value" });
  const message = h("p", { class: "guide-say", role: "status" });
  const input = h("input", { type: "range", min, max, step: 1, value, "aria-label": ctx.t(label) });
  const draw = () => {
    const current = Number(input.value);
    count.textContent = String(current);
    output.replaceChildren(...rows(current).map(([name, fact]) => h("div", { class: "guide-fact" },
      h("span", { text: ctx.t(name) }),
      h("strong", {}, typeof fact === "object" && !("es" in fact) ? fact : ctx.t(fact)))));
    message.textContent = say ? ctx.t(say(current)) : "";
  };
  input.addEventListener("input", draw);
  draw();
  return h("div", { class: "guide-scene" },
    h("div", { class: "guide-stage" }, h("label", { class: "guide-range" }, h("span", { text: ctx.t(label) }), count, input), output),
    message);
}

export function steps(values) {
  return h("span", { class: "guide-steps" }, values.map((value, index) => h("span", {}, h("small", { text: String(index + 1) }), String(value))));
}

// Votación paso a paso: cada toque es el voto de la siguiente persona.
// decide(tally, votesCast) devuelve { say, tone, done, winner } o null si aún falta.
export function voting(ctx, { voters, candidates = voters, badge, decide }) {
  return scene({ votes: [] }, (state, set, reset) => {
    const tally = {};
    state.votes.forEach((name) => { tally[name] = (tally[name] || 0) + 1; });
    const result = decide(tally, state.votes.length);
    const voter = voters[state.votes.length];
    const closed = Boolean(result?.done) || !voter;
    return {
      nodes: [
        people(candidates.map((item) => person({
          ...item,
          note: ctx.t(UI.votes, { count: tally[item.name] || 0 }),
          badge: result?.winner === item.name ? result.badge || "" : !result?.winner && badge?.name === item.name ? badge.text : "",
          tone: result?.winner === item.name ? result.tone : "",
          disabled: closed || voter?.name === item.name && !item.canSelfVote,
          onclick: () => set({ votes: [...state.votes, item.name] })
        }))),
        row(resetButton(ctx, reset))
      ],
      say: result?.say || (voter ? ctx.t(UI.tapVote, { name: voter.name }) : ""),
      tone: result?.tone || "info"
    };
  });
}

// Test final: [{ q, options: [T], answer, why }]
export function quiz(ctx, questions) {
  return scene({ index: 0, chosen: -1, score: 0 }, (state, set, reset) => {
    const total = questions.length;
    if (state.index >= total) {
      const perfect = state.score === total;
      return {
        nodes: [
          h("div", { class: "guide-score" }, h("span", { "aria-hidden": "true" }, perfect ? "🏆" : "📖"), h("strong", { text: ctx.t(UI.quizEnd, { score: state.score, total }) })),
          row(resetButton(ctx, reset))
        ],
        say: ctx.t(perfect ? UI.quizPerfect : UI.quizRetry),
        tone: perfect ? "good" : "info"
      };
    }
    const item = questions[state.index];
    const answered = state.chosen >= 0;
    const right = state.chosen === item.answer;
    return {
      nodes: [
        h("p", { class: "guide-quiz-count", text: ctx.t(UI.quizCount, { current: state.index + 1, total }) }),
        h("p", { class: "guide-quiz-question", text: ctx.t(item.q) }),
        h("div", { class: "guide-quiz-options" }, item.options.map((option, index) => h("button", {
          type: "button",
          class: `guide-option ${answered && index === item.answer ? "is-right" : ""} ${answered && index === state.chosen && !right ? "is-wrong" : ""}`,
          key: `option-${state.index}-${index}`,
          disabled: answered,
          onclick: () => set({ chosen: index, score: state.score + (index === item.answer ? 1 : 0) })
        }, ctx.t(option)))),
        answered ? row(button(ctx.t(UI.next), () => set({ index: state.index + 1, chosen: -1 }), { key: "quiz-next" })) : null
      ],
      say: answered ? `${ctx.t(right ? UI.right : UI.wrong)} ${ctx.t(item.why)}` : "",
      tone: answered ? (right ? "good" : "bad") : "info"
    };
  });
}
