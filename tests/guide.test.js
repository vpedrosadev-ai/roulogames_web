// Guías interactivas: comprueba que los números que enseñan coinciden con los motores y
// que todas las escenas se dibujan y responden en los tres idiomas. Usa un DOM mínimo
// propio para no añadir dependencias.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { GUIDES } from "../public/guide/guide-index.js";
import { GUIDE_LANGUAGES, quiz, translateGuide } from "../public/guide/guide-kit.js";
import { DECK } from "../public/guide/games/belowzero.js";
import { hostagesFor } from "../public/guide/games/countdown.js";
import { GUESS_POINTS } from "../public/guide/games/emojicode.js";
import { CLIPS, POINTS } from "../public/guide/games/mangoless.js";
import { REWARDS, SETUP } from "../public/guide/games/mind.js";
import { RULES } from "../public/guide/games/resistance.js";
import { recommendedRoles } from "../public/guide/games/wolf.js";
import { evaluate, pointsFor } from "../public/guide/games/wordduel.js";
import { buildBelowZeroDeck } from "../belowzero-engine.js";
import { COUNTDOWN_MAX_PLAYERS, COUNTDOWN_MIN_PLAYERS, countdownHostagesFor } from "../countdown-engine.js";
import { mindRewardForLevel, mindSetupForPlayers } from "../mind-engine.js";
import { recommendedWolfRoles } from "../wolf-engine.js";
import { evaluateWordDuelGuess } from "../word-duel-engine.js";

const source = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

class FakeNode {
  constructor(tag) {
    this.tag = tag;
    this.children = [];
    this.attributes = {};
    this.listeners = {};
    this.dataset = {};
    this.className = "";
    this.text = "";
    this.style = { setProperty() {} };
  }
  append(...nodes) { this.children.push(...nodes); }
  replaceChildren(...nodes) { this.children = nodes; }
  setAttribute(name, value) { this.attributes[name] = value; if (name === "value") this.value = value; }
  addEventListener(name, listener) { this.listeners[name] = listener; }
  get disabled() { return "disabled" in this.attributes; }
  set textContent(value) { this.text = String(value); this.children = []; }
  get textContent() { return this.text + this.children.map((child) => (typeof child === "string" ? child : child.textContent)).join(" "); }
  all() { return [this, ...this.children.flatMap((child) => (typeof child === "string" ? [] : child.all()))]; }
  querySelectorAll() { return this.all().filter((node) => node.dataset.key); }
  focus() {}
}

globalThis.document = {
  activeElement: null,
  createElement: (tag) => new FakeNode(tag),
  createElementNS: (_, tag) => new FakeNode(tag)
};

const contextFor = (language) => ({ language, t: (text, vars) => translateGuide(text, language, vars) });

function assertReadable(node, where) {
  const text = node.textContent;
  assert.doesNotMatch(text, /undefined|NaN|\[object|\{\w+\}/, `${where}: ${text}`);
}

test("las tablas de las guías coinciden con los motores", async () => {
  for (let count = COUNTDOWN_MIN_PLAYERS; count <= COUNTDOWN_MAX_PLAYERS; count += 1) assert.deepEqual(hostagesFor(count), countdownHostagesFor(count));
  for (let count = 2; count <= 6; count += 1) {
    const { maxLevel, lives } = mindSetupForPlayers(count);
    assert.deepEqual(SETUP[count], [maxLevel, lives]);
  }
  for (let level = 1; level <= 12; level += 1) assert.equal(REWARDS[level] || "", mindRewardForLevel(level));
  for (let count = 5; count <= 20; count += 1) assert.deepEqual(recommendedRoles(count), recommendedWolfRoles(count));
  assert.deepEqual(DECK.flatMap(({ value, copies }) => Array(copies).fill(value)), buildBelowZeroDeck());
  for (const [guess, target] of [["tapa", "pato"], ["tango", "mango"], ["raton", "ratón"], ["cana", "caña"]]) assert.deepEqual(evaluate(guess, target), evaluateWordDuelGuess(guess, target));
});

test("las reglas que viven en archivos sin exportar siguen igual", async () => {
  const [server, app, duel, emoji] = await Promise.all(["server.js", "public/app.js", "word-duel-engine.js", "emoji-code-engine.js"].map(source));
  for (const [count, rule] of Object.entries(RULES)) assert.ok(server.includes(`${count}: { spies: ${rule.spies}, teams: [${rule.teams.join(", ")}] }`), `Resistencia con ${count}`);
  assert.ok(app.includes(`normal: [${CLIPS.normal.join(", ")}]`) && app.includes(`pro: [${CLIPS.pro.join(", ")}]`));
  assert.ok(app.includes(`SCORE_STEPS = [${POINTS.join(", ")}]`));
  assert.ok(emoji.includes(`[${GUESS_POINTS.join(", ")}][Math.max(0, attempt - 1)]`));
  assert.match(duel, /\(WORD_DUEL_MAX_ATTEMPTS - attemptIndex\) \* 10 \* lengthMultiplier/);
  assert.equal(pointsFor(5, 1), 180);
  assert.equal(pointsFor(8, 6), 60);
});

test("cada vista de juego tiene su guía y un botón para abrirla", async () => {
  const html = await source("public/index.html");
  for (const guide of GUIDES) {
    assert.match(html, new RegExp(`id="${guide.view}" data-guide="${guide.id}"`));
    assert.ok(html.includes(`data-guide-open="${guide.id}"`), guide.id);
    // «¡A jugar!» navega pulsando este botón.
    assert.match(html, new RegExp(`class="nav-link" data-view-target="${guide.view}"`));
  }
});

for (const guide of GUIDES) {
  test(`guía de ${guide.name}: todas las escenas responden en es, ca y en`, async () => {
    const content = await guide.load();
    for (const question of content.quiz) assert.ok(question.options[question.answer], "respuesta fuera de rango");
    for (const language of GUIDE_LANGUAGES) {
      const ctx = contextFor(language);
      const scenes = [...content.steps.map((step) => [translateGuide(step.title, language), step.scene]), ["quiz", () => quiz(ctx, content.quiz)]];
      for (const [name, build] of scenes) {
        // Pulsaciones al azar sobre lo que haya en pantalla: llega a los estados finales.
        for (let attempt = 0; attempt < 6; attempt += 1) {
          const root = build(ctx);
          assertReadable(root, name);
          for (let click = 0; click < 25; click += 1) {
            const active = root.all().filter((node) => node.listeners.click && !node.disabled);
            if (!active.length) break;
            active[Math.floor(Math.random() * active.length)].listeners.click({ target: {} });
            assertReadable(root, name);
          }
          for (const input of root.all().filter((node) => node.listeners.input)) {
            for (let value = Number(input.attributes.min); value <= Number(input.attributes.max); value += 1) {
              input.value = value;
              input.listeners.input();
              assertReadable(root, `${name} (${value})`);
            }
          }
        }
      }
    }
  });
}
