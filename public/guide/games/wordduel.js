import { T, button, h, lookup, people, person, resetButton, row, scene, steps as stepList, tabs } from "../guide-kit.js";

// Misma cuenta que scoreFor() en word-duel-engine.js (lo comprueba el test).
export const pointsFor = (length, attempt) => (7 - attempt) * 10 * (length - 2);

const normalize = (text) => text.trim().toLocaleLowerCase("es").normalize("NFD").replace(/n\u0303/g, "ñ").replace(/[\u0300-\u036f]/g, "");

// Igual que evaluateWordDuelGuess(): primero los verdes; los amarillos gastan las letras
// que queden, así una letra repetida no se marca de más.
export function evaluate(rawGuess, rawTarget) {
  const guess = normalize(rawGuess);
  const target = normalize(rawTarget);
  const result = Array(guess.length).fill("absent");
  const left = {};
  [...target].forEach((letter, index) => {
    if (guess[index] === letter) result[index] = "correct";
    else left[letter] = (left[letter] || 0) + 1;
  });
  [...guess].forEach((letter, index) => {
    if (result[index] === "correct" || !left[letter]) return;
    result[index] = "present";
    left[letter] -= 1;
  });
  return result;
}

const DEAL = {
  before: T("Cada uno escribe una palabra en secreto.", "Cadascú escriu una paraula en secret.", "Everyone secretly writes a word."),
  after: T("La app las reparte: nunca te toca la tuya.", "L'app les reparteix: mai et toca la teva.", "The app deals them out: you never get your own."),
  go: T("Repartir palabras", "Repartir paraules", "Deal the words"),
  from: T("adivina la de {name}", "endevina la de {name}", "guesses {name}'s word")
};

function dealScene(ctx) {
  const cast = [["🦊", "Ana", "MANGO"], ["🐻", "Leo", "PLAYA"], ["🐸", "Mar", "TIGRE"], ["🦉", "Pau", "RELOJ"]];
  return scene({ shift: 0 }, (state, set, reset) => ({
    nodes: [
      people(cast.map(([emoji, name, word], index) => person({ emoji, name, note: state.shift ? ctx.t(DEAL.from, { name: cast[(index + state.shift) % cast.length][1] }) : word, tone: state.shift ? "accent" : "" }))),
      row(state.shift ? resetButton(ctx, reset) : button(ctx.t(DEAL.go), () => set({ shift: 1 + Math.floor(Math.random() * 3) }), { key: "deal", kind: "primary" }))
    ],
    say: ctx.t(state.shift ? DEAL.after : DEAL.before),
    tone: state.shift ? "good" : "info"
  }));
}

const PLAY = {
  start: T("Adivina la palabra de 5 letras. Elige una o escribe la tuya.", "Endevina la paraula de 5 lletres. Tria'n una o escriu la teva.", "Guess the 5-letter word. Pick one or type your own."),
  clue: T("🟩 en su sitio · 🟨 está, pero en otro sitio · ⬛ no está. Te quedan {left} intentos.", "🟩 al seu lloc · 🟨 hi és, però en un altre lloc · ⬛ no hi és. Et queden {left} intents.", "🟩 right place · 🟨 in the word, wrong place · ⬛ not in the word. {left} tries left."),
  win: T("¡MANGO! Acertar en el intento {attempt} con 5 letras vale {points} puntos.", "MANGO! Encertar a l'intent {attempt} amb 5 lletres val {points} punts.", "MANGO! Getting it on try {attempt} with 5 letters is worth {points} points."),
  lost: T("Seis fallos: 0 puntos en esta ronda. Era MANGO.", "Sis errors: 0 punts en aquesta ronda. Era MANGO.", "Six misses: 0 points this round. It was MANGO."),
  input: T("Tu palabra", "La teva paraula", "Your word"),
  send: T("Probar", "Provar", "Try")
};

function playScene(ctx) {
  const target = "mango";
  return scene({ tries: [] }, (state, set, reset) => {
    const won = state.tries.includes(target);
    const over = won || state.tries.length >= 6;
    const add = (word) => set({ tries: [...state.tries, normalize(word)] });
    const input = h("input", { class: "guide-input", maxlength: 5, minlength: 5, required: true, pattern: "[A-Za-zÀ-ÿñÑ]{5}", autocomplete: "off", autocapitalize: "characters", spellcheck: "false", "aria-label": ctx.t(PLAY.input), placeholder: ctx.t(PLAY.input), key: "word" });
    return {
      nodes: [
        h("div", { class: "guide-board" }, Array.from({ length: Math.max(3, Math.min(6, state.tries.length + 1)) }, (_, line) => {
          const word = state.tries[line] || "";
          const marks = word ? evaluate(word, target) : [];
          return h("div", { class: "guide-board-line" }, Array.from({ length: 5 }, (__, index) => h("span", { class: marks[index] ? `is-${marks[index]}` : "" }, (word[index] || "").toUpperCase())));
        })),
        over ? row(resetButton(ctx, reset)) : h("form", { class: "guide-row", onsubmit: (event) => { event.preventDefault(); if (input.value.trim().length === 5) add(input.value); } }, input, h("button", { type: "submit", class: "guide-button is-primary", key: "send" }, ctx.t(PLAY.send))),
        over ? null : row(["campo", "tango", "nieve", "mango"].filter((word) => !state.tries.includes(word)).map((word) => button(word.toUpperCase(), () => add(word), { key: word })))
      ],
      say: won ? ctx.t(PLAY.win, { attempt: state.tries.length, points: pointsFor(5, state.tries.length) }) : over ? ctx.t(PLAY.lost) : ctx.t(state.tries.length ? PLAY.clue : PLAY.start, { left: 6 - state.tries.length }),
      tone: won ? "good" : over ? "bad" : "info"
    };
  });
}

export const steps = [
  {
    tab: T("Proponer", "Proposar", "Setting words"),
    title: T("Tu palabra es el reto de otra persona", "La teva paraula és el repte d'una altra persona", "Your word is someone else's puzzle"),
    body: [
      T("Al empezar cada ronda, todos escribís una palabra en español con las letras que pida la ronda.", "En començar cada ronda, tots escriviu una paraula en castellà amb les lletres que demani la ronda.", "At the start of each round, everyone writes a Spanish word with the number of letters that round asks for."),
      T("Después se reparten y cada uno adivina la que le ha tocado, todos a la vez.", "Després es reparteixen i cadascú endevina la que li ha tocat, tots alhora.", "Then they are dealt out and everyone guesses theirs at the same time.")
    ],
    scene: dealScene
  },
  {
    tab: T("Adivinar", "Endevinar", "Guessing"),
    title: T("Seis intentos y tres colores", "Sis intents i tres colors", "Six tries, three colours"),
    body: [
      T("Cada intento tiene que ser una palabra. Los colores te dicen qué letras has acertado.", "Cada intent ha de ser una paraula. Els colors et diuen quines lletres has encertat.", "Every try must be a word. The colours tell you which letters you got right."),
      T("Las tildes no cuentan (raton vale por ratón), pero la ñ sí es otra letra.", "Els accents no compten (raton val per ratón), però la ñ sí que és una altra lletra.", "Accents do not matter (raton counts as ratón), but ñ is a different letter from n.")
    ],
    tip: T("si repites una letra que solo está una vez, solo se marca una de las dos.", "si repeteixes una lletra que només hi és un cop, només se'n marca una de les dues.", "if you repeat a letter that appears only once, only one of them is marked."),
    scene: playScene
  },
  {
    tab: T("Puntos", "Punts", "Scoring"),
    title: T("Palabras largas, premios grandes", "Paraules llargues, premis grans", "Longer words, bigger rewards"),
    body: [T("Puntúas más cuanto antes aciertes y cuantas más letras tenga la palabra. Mueve la longitud para comparar.", "Puntues més com abans encertis i com més lletres tingui la paraula. Mou la longitud per comparar.", "You score more the sooner you get it and the longer the word is. Move the length to compare.")],
    scene: (ctx) => lookup(ctx, {
      label: T("Letras de la palabra", "Lletres de la paraula", "Letters in the word"), min: 4, max: 8, value: 5,
      rows: (length) => [
        [T("Puntos según el intento", "Punts segons l'intent", "Points by try"), stepList([1, 2, 3, 4, 5, 6].map((attempt) => pointsFor(length, attempt)))],
        [T("Si no la sacas", "Si no la treus", "If you miss it"), "0"]
      ]
    })
  },
  {
    tab: T("Trucos", "Trucs", "Tricks"),
    title: T("Piensa a dos bandas", "Pensa a dues bandes", "Play both sides"),
    body: [T("Hay dos maneras de sacar ventaja.", "Hi ha dues maneres de treure avantatge.", "There are two ways to get ahead.")],
    scene: (ctx) => tabs(ctx, [
      { icon: "✍️", label: T("Al proponer", "En proposar", "Setting a word"), points: [
        T("Las letras repetidas despistan mucho.", "Les lletres repetides despisten molt.", "Repeated letters are very misleading."),
        T("También las palabras con muchas parecidas: gato, pato, rato…", "També les paraules amb moltes de semblants: gato, pato, rato…", "So are words with many lookalikes: gato, pato, rato…"),
        T("No valen los nombres propios.", "No valen els noms propis.", "Proper names are not allowed.")
      ] },
      { icon: "🔍", label: T("Al adivinar", "En endevinar", "Guessing"), points: [
        T("Empieza con una palabra de muchas vocales.", "Comença amb una paraula amb moltes vocals.", "Start with a word full of vowels."),
        T("En el segundo intento prueba letras nuevas en vez de repetir.", "Al segon intent prova lletres noves en comptes de repetir.", "On your second try, test new letters instead of repeating.")
      ] }
    ])
  }
];

export const quiz = [
  { q: T("La palabra es PATO y pruebas TAPA. ¿De qué color sale la segunda A de TAPA?", "La paraula és PATO i proves TAPA. De quin color surt la segona A de TAPA?", "The word is PATO and you try TAPA. What colour is the second A in TAPA?"),
    options: [T("🟨 Amarillo", "🟨 Groc", "🟨 Yellow"), T("⬛ Gris", "⬛ Gris", "⬛ Grey"), T("🟩 Verde", "🟩 Verd", "🟩 Green")], answer: 1,
    why: T("PATO solo tiene una A y ya la ha usado la primera, en verde.", "PATO només té una A i ja l'ha fet servir la primera, en verd.", "PATO has only one A, and the first one already used it, in green.") },
  { q: T("¿Puede tocarte adivinar tu propia palabra?", "Et pot tocar endevinar la teva pròpia paraula?", "Can you be given your own word?"),
    options: [T("Sí, si hay mala suerte", "Sí, si hi ha mala sort", "Yes, if you are unlucky"), T("Nunca", "Mai", "Never")], answer: 1,
    why: T("El reparto lo evita siempre.", "El repartiment ho evita sempre.", "The deal always prevents it.") }
];
