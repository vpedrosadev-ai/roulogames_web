// Guías interactivas "Cómo se juega". Igual que los juegos de public/mind/ o
// public/countdown/, el módulo es autocontenido: app.js solo crea el controlador y
// avisa de los cambios de idioma.
//
// Cualquier elemento con data-guide-open="<id>" abre esa guía (vacío = índice), también
// los que otros módulos crean después. ?guide=<id> en la URL la abre al cargar.

import { GUIDES, findGuide } from "./guide-index.js";
import { T, h, button, quiz, translateGuide } from "./guide-kit.js";

const UI = {
  howTo: T("Cómo se juega", "Com es juga", "How to play"),
  allGuides: T("Guías interactivas de todos los juegos", "Guies interactives de tots els jocs", "Interactive guides for every game"),
  indexTitle: T("¿A qué queréis jugar?", "A què voleu jugar?", "What do you want to play?"),
  indexText: T("Cada guía se aprende tocando: prueba las reglas antes de empezar la partida.", "Cada guia s'aprèn tocant: prova les regles abans de començar la partida.", "Learn each game by tapping: try the rules before you start playing."),
  games: T("Juegos", "Jocs", "Games"),
  close: T("Cerrar", "Tancar", "Close"),
  share: T("Copiar enlace", "Copiar enllaç", "Copy link"),
  shared: T("¡Copiado!", "Copiat!", "Copied!"),
  previous: T("Anterior", "Anterior", "Back"),
  next: T("Siguiente", "Següent", "Next"),
  play: T("¡A jugar!", "A jugar!", "Let's play!"),
  tip: T("Consejo", "Consell", "Tip"),
  quizTab: T("Test", "Test", "Quiz"),
  quizTitle: T("¿Lo tienes?", "Ho tens?", "Got it?"),
  quizText: T("Unas preguntas rápidas con las dudas que más salen en la mesa.", "Unes preguntes ràpides amb els dubtes que més surten a taula.", "A few quick questions on what people ask most at the table."),
  failed: T("No se ha podido cargar la guía. Comprueba la conexión y vuelve a probar.", "No s'ha pogut carregar la guia. Comprova la connexió i torna-ho a provar.", "The guide could not be loaded. Check your connection and try again."),
  chapters: T("Pasos de la guía", "Passos de la guia", "Guide steps")
};

export function createGuideController({ getLanguage }) {
  const t = (text, vars) => translateGuide(text, getLanguage(), vars);
  const ctx = { t, get language() { return getLanguage(); } };
  let dialog = null;
  let current = null; // { guide, steps, index }
  let request = 0;

  document.addEventListener("click", (event) => {
    const opener = event.target.closest?.("[data-guide-open]");
    if (opener) void open(opener.dataset.guideOpen || activeGuideId());
  });

  // Pestaña lateral: sirve para consultar las reglas sin salir de la sala.
  const tab = h("button", { type: "button", class: "guide-tab", "data-guide-open": "" }, "?");
  document.body.append(tab);

  function activeGuideId() {
    return document.querySelector(".view.active[data-guide]")?.dataset.guide || "";
  }

  function applyLanguage() {
    document.querySelectorAll("[data-guide-label]").forEach((node) => {
      node.textContent = t(node.dataset.guideLabel === "all" ? UI.allGuides : UI.howTo);
    });
    tab.setAttribute("aria-label", t(UI.howTo));
    tab.title = t(UI.howTo);
  }

  function ensureDialog() {
    if (dialog) return;
    dialog = h("dialog", { class: "guide-dialog", "aria-labelledby": "guideTitle" });
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) close();
    });
    // Escape o gesto de volver. El evento llega con retraso: si mientras tanto se ha
    // abierto otra guía, no hay que tocarla.
    dialog.addEventListener("close", () => {
      if (!dialog.open && document.documentElement.classList.contains("guide-is-open")) close();
    });
    dialog.addEventListener("keydown", (event) => {
      if (!current || event.target.closest?.("input")) return;
      if (event.key === "ArrowRight") go(current.index + 1);
      else if (event.key === "ArrowLeft") go(current.index - 1);
    });
    document.body.append(dialog);
  }

  function close() {
    request += 1;
    current = null;
    document.documentElement.classList.remove("guide-is-open");
    dialog.close();
    dialog.replaceChildren();
    setUrl("");
  }

  function setUrl(id) {
    const url = new URL(window.location.href);
    if (id) url.searchParams.set("guide", id);
    else url.searchParams.delete("guide");
    if (url.href !== window.location.href) window.history.replaceState(window.history.state, "", url);
  }

  async function open(id = "") {
    ensureDialog();
    const guide = findGuide(id);
    const ticket = ++request;
    let content = null;
    if (guide) {
      try {
        content = await guide.load();
      } catch {
        content = { steps: [], failed: true };
      }
      // Se cerró o se pidió otra guía mientras cargaba esta.
      if (ticket !== request) return;
    }
    current = guide ? { guide, steps: [...content.steps, ...(content.quiz ? [quizStep(content.quiz)] : [])], index: 0, failed: content.failed } : null;
    if (guide) renderGuide();
    else renderIndex();
    if (!dialog.open) dialog.showModal();
    document.documentElement.classList.add("guide-is-open");
    dialog.querySelector("h2")?.focus({ preventScroll: true });
  }

  function quizStep(questions) {
    return { tab: UI.quizTab, title: UI.quizTitle, body: [UI.quizText], scene: () => quiz(ctx, questions) };
  }

  function paint(colors) {
    dialog.style.setProperty("--guide-accent", colors[0]);
    dialog.style.setProperty("--guide-accent-2", colors[1]);
    dialog.style.setProperty("--guide-bg", colors[2]);
  }

  function renderIndex() {
    paint(["#f6c85a", "#8fd0a8", "#1c2a22"]);
    dialog.replaceChildren(
      h("header", { class: "guide-head" },
        h("div", { class: "guide-head-title" }, h("span", { class: "guide-mark", "aria-hidden": "true" }, "🥭"), h("h2", { id: "guideTitle", tabindex: "-1", text: t(UI.indexTitle) })),
        button("✕", close, { key: "close", kind: "icon" })),
      h("div", { class: "guide-index" },
        h("p", { text: t(UI.indexText) }),
        h("div", { class: "guide-index-grid" }, GUIDES.map((guide) => h("button", {
          type: "button",
          class: "guide-index-card",
          "data-guide-open": guide.id,
          style: { "--guide-accent": guide.colors[0], "--guide-bg": guide.colors[2] }
        },
        h("span", { class: "guide-mark", "aria-hidden": "true" }, guide.icon),
        h("strong", { text: guide.name }),
        h("span", { text: t(guide.pitch) }),
        h("small", { text: t(guide.players) })))))
    );
    dialog.querySelector('[data-key="close"]').setAttribute("aria-label", t(UI.close));
  }

  function renderGuide() {
    const { guide, steps, failed } = current;
    paint(guide.colors);
    setUrl(guide.id);
    const share = button(t(UI.share), async () => {
      const url = new URL(window.location.pathname, window.location.origin);
      url.searchParams.set("guide", guide.id);
      try {
        await navigator.clipboard.writeText(url.href);
        share.textContent = t(UI.shared);
        setTimeout(() => { share.textContent = t(UI.share); }, 1400);
      } catch {
        // Sin permiso de portapapeles (o sin HTTPS): se enseña para copiarlo a mano.
        window.prompt(t(UI.share), url.href);
      }
    }, { key: "share", kind: "quiet" });
    const closeButton = button("✕", close, { key: "close", kind: "icon" });
    closeButton.setAttribute("aria-label", t(UI.close));
    dialog.replaceChildren(
      h("header", { class: "guide-head" },
        h("div", { class: "guide-head-title" },
          h("span", { class: "guide-mark", "aria-hidden": "true" }, guide.icon),
          h("div", {}, h("h2", { id: "guideTitle", tabindex: "-1", text: guide.name }), h("small", { text: t(guide.players) }))),
        h("div", { class: "guide-head-actions" }, button(t(UI.games), () => { void open(""); setUrl(""); }, { key: "games", kind: "quiet" }), share, closeButton)),
      failed ? h("p", { class: "guide-failed", text: t(UI.failed) }) : h("nav", { class: "guide-chapters", "aria-label": t(UI.chapters) },
        steps.map((step, index) => h("button", { type: "button", "data-step": index, onclick: () => go(index) }, h("i", { "aria-hidden": "true" }, String(index + 1)), h("span", { text: t(step.tab) })))),
      h("div", { class: "guide-body" }),
      h("footer", { class: "guide-foot" })
    );
    if (!failed) go(0, false);
  }

  function go(index, moveFocus = true) {
    const { steps, guide } = current;
    if (index < 0 || index >= steps.length) return;
    current.index = index;
    const step = steps[index];
    const last = index === steps.length - 1;
    const body = dialog.querySelector(".guide-body");
    const heading = h("h3", { tabindex: "-1", text: t(step.title) });
    body.replaceChildren(
      h("section", { class: "guide-copy" },
        heading,
        step.body.map((text) => h("p", { text: t(text) })),
        step.tip ? h("p", { class: "guide-tip" }, h("strong", { text: `${t(UI.tip)}: ` }), t(step.tip)) : null),
      step.scene(ctx)
    );
    body.scrollTop = 0;
    dialog.querySelectorAll("[data-step]").forEach((node) => {
      const position = Number(node.dataset.step);
      node.classList.toggle("is-done", position < index);
      if (position === index) {
        node.setAttribute("aria-current", "step");
        node.parentElement.scrollTo({ left: node.offsetLeft - 60, behavior: "auto" });
      } else node.removeAttribute("aria-current");
    });
    dialog.querySelector(".guide-foot").replaceChildren(
      button(`← ${t(UI.previous)}`, () => go(index - 1), { key: "previous", kind: "quiet", disabled: index === 0 }),
      h("span", { text: `${index + 1} / ${steps.length}` }),
      last
        ? button(t(UI.play), () => { close(); play(guide); }, { key: "next", kind: "primary" })
        : button(`${t(UI.next)} →`, () => go(index + 1), { key: "next", kind: "primary" })
    );
    if (moveFocus) heading.focus({ preventScroll: true });
  }

  // Si ya está en el juego no se toca nada: navegar le sacaría de su sala. Si cambia de
  // juego se pulsa su botón del menú, no showView(): Duelo de Palabras y Código Emoji
  // solo liberan la sala al oír ese clic.
  function play(guide) {
    if (document.querySelector(`#${guide.view}`)?.classList.contains("active")) return;
    document.querySelector(`.nav-link[data-view-target="${guide.view}"]`)?.click();
  }

  function openFromUrl() {
    const params = new URLSearchParams(window.location.search);
    if (params.has("guide")) void open(params.get("guide"));
  }

  return { applyLanguage, open, openFromUrl };
}
