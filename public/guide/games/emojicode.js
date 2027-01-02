import { T, button, h, lookup, people, person, resetButton, row, scene, steps as stepList, tabs } from "../guide-kit.js";

// Puntos por intento, iguales que finishTurn() en emoji-code-engine.js (lo comprueba el test).
export const GUESS_POINTS = [10, 7, 5];

const GUESSER = T("Adivina", "Endevina", "Guesses");
const LEADER = T("Líder", "Líder", "Leader");
const CODER = T("Codifica", "Codifica", "Codes");
const TURN = {
  say: T("Turno {turn} de 4: {guesser} adivina y {leader} elige la película. Los demás también escriben su código.", "Torn {turn} de 4: {guesser} endevina i {leader} tria la pel·lícula. Els altres també escriuen el seu codi.", "Turn {turn} of 4: {guesser} guesses and {leader} picks the movie. Everyone else writes a code too."),
  next: T("Siguiente turno →", "Torn següent →", "Next turn →")
};

function turnScene(ctx) {
  const cast = [["🦊", "Ana"], ["🐻", "Leo"], ["🐸", "Mar"], ["🦉", "Pau"]];
  return scene({ turn: 0 }, (state, set) => {
    const leader = (state.turn + 1) % cast.length;
    return {
      nodes: [
        people(cast.map(([emoji, name], index) => person({ emoji, name, note: ctx.t(index === state.turn ? GUESSER : index === leader ? LEADER : CODER), tone: index === state.turn ? "accent" : index === leader ? "red" : "" }))),
        row(button(ctx.t(TURN.next), () => set({ turn: leader }), { key: "next", kind: "primary" }))
      ],
      say: ctx.t(TURN.say, { turn: state.turn + 1, guesser: cast[state.turn][1], leader: cast[leader][1] })
    };
  });
}

const GUESS = {
  ask: T("¿Qué película es? Intento {attempt} de 3: vale {points} puntos.", "Quina pel·lícula és? Intent {attempt} de 3: val {points} punts.", "Which movie is it? Try {attempt} of 3: worth {points} points."),
  wrong: T("No es «{guess}». Intento {attempt} de 3: ahora vale {points} puntos.", "No és «{guess}». Intent {attempt} de 3: ara val {points} punts.", "It is not “{guess}”. Try {attempt} of 3: now worth {points} points."),
  right: T("¡Titanic! +{points} para quien adivina y +2 para cada persona que escribió un código.", "Titanic! +{points} per a qui endevina i +2 per a cada persona que va escriure un codi.", "Titanic! +{points} for the guesser and +2 for everyone who wrote a code."),
  lost: T("Tres fallos: nadie puntúa. Era Titanic.", "Tres errors: ningú puntua. Era Titanic.", "Three misses: nobody scores. It was Titanic.")
};

function guessScene(ctx) {
  const codes = [["🐻", "Leo", "🚢🧊💔"], ["🐸", "Mar", "👫🎨🚪🌊"], ["🦉", "Pau", "🎻🛳️⬇️"]];
  const movies = ["Náufrago", "Tiburón", "Titanic", "Waterworld"];
  return scene({ tries: [] }, (state, set, reset) => {
    const won = state.tries.includes(2);
    const over = won || state.tries.length >= 3;
    const attempt = state.tries.length + 1;
    return {
      nodes: [
        h("div", { class: "guide-clue-cards" }, codes.map(([emoji, name, code]) => h("div", { class: "guide-clue" }, h("small", {}, `${emoji} ${name}`), h("strong", { class: "is-emoji", text: code })))),
        row(...(over ? [resetButton(ctx, reset)] : movies.map((movie, index) => button(movie, () => set({ tries: [...state.tries, index] }), { key: `movie-${index}`, disabled: state.tries.includes(index) }))))
      ],
      say: won ? ctx.t(GUESS.right, { points: GUESS_POINTS[attempt - 2] }) : over ? ctx.t(GUESS.lost)
        : ctx.t(state.tries.length ? GUESS.wrong : GUESS.ask, { attempt, points: GUESS_POINTS[attempt - 1], guess: movies[state.tries.at(-1)] }),
      tone: won ? "good" : state.tries.length ? "bad" : "info"
    };
  });
}

const BUILD = {
  ask: T("Codifica «Buscando a Nemo». Toca emojis para construir tu código.", "Codifica «Buscant en Nemo». Toca emojis per construir el teu codi.", "Code “Finding Nemo”. Tap emojis to build your code."),
  clear: T("El 🐠 y el 🔎 cuentan la historia: un pez al que buscan. ¡Buen código!", "El 🐠 i el 🔎 expliquen la història: un peix que busquen. Bon codi!", "🐠 and 🔎 tell the story: a fish being looked for. Great code!"),
  vague: T("De momento podría ser cualquier película. Piensa en qué pasa, no solo en dónde.", "De moment podria ser qualsevol pel·lícula. Pensa en què passa, no només on.", "So far it could be any movie. Think about what happens, not just where.")
};

function buildScene(ctx) {
  const palette = ["🐠", "🌊", "🔎", "👨‍👦", "🦈", "🐢", "🏖️", "🎬"];
  return scene({ code: [] }, (state, set, reset) => {
    const good = state.code.includes("🐠") && state.code.includes("🔎");
    return {
      nodes: [
        h("div", { class: "guide-code" }, state.code.join("") || "…"),
        h("div", { class: "guide-palette" }, palette.map((emoji) => button(emoji, () => set({ code: [...state.code, emoji] }), { key: emoji, disabled: state.code.length >= 12 }))),
        row(resetButton(ctx, reset))
      ],
      say: ctx.t(!state.code.length ? BUILD.ask : good ? BUILD.clear : BUILD.vague),
      tone: good ? "good" : "info"
    };
  });
}

export const steps = [
  {
    tab: T("Turnos", "Torns", "Turns"),
    title: T("Uno adivina, el resto cifra", "Un endevina, la resta xifra", "One guesses, the rest encode"),
    body: [
      T("En cada turno, el líder elige una película (la app le sugiere una) y todos menos quien adivina la convierten en emojis.", "A cada torn, el líder tria una pel·lícula (l'app n'hi suggereix una) i tothom menys qui endevina la converteix en emojis.", "Each turn the leader picks a movie (the app suggests one) and everyone but the guesser turns it into emojis."),
      T("Los papeles rotan: en cada ronda todo el mundo adivina una vez.", "Els papers roten: a cada ronda tothom endevina una vegada.", "Roles rotate: everyone guesses once per round.")
    ],
    scene: turnScene
  },
  {
    tab: T("Cifrar", "Xifrar", "Encoding"),
    title: T("Solo emojis, 12 como máximo", "Només emojis, 12 com a màxim", "Emojis only, 12 at most"),
    body: [T("No valen letras ni números. Cada uno escribe su código sin ver los de los demás, así que cada código aporta algo distinto.", "No valen lletres ni números. Cadascú escriu el seu codi sense veure els dels altres, així que cada codi aporta una cosa diferent.", "No letters or numbers. Everyone writes their code without seeing the others, so each one adds something different.")],
    tip: T("piensa en la escena que todo el mundo recuerda.", "pensa en l'escena que tothom recorda.", "think of the scene everyone remembers."),
    scene: buildScene
  },
  {
    tab: T("Adivinar", "Endevinar", "Guessing"),
    title: T("Tres intentos para acertar", "Tres intents per encertar", "Three tries to get it"),
    body: [T("Cuando todos han terminado, quien adivina ve todos los códigos a la vez. Cuantos menos intentos use, más puntos gana.", "Quan tothom ha acabat, qui endevina veu tots els codis alhora. Com menys intents faci servir, més punts guanya.", "When everyone is done, the guesser sees all the codes at once. Fewer tries means more points.")],
    scene: guessScene
  },
  {
    tab: T("Puntos", "Punts", "Scoring"),
    title: T("Aquí interesa ayudar", "Aquí interessa ajudar", "Helping pays off"),
    body: [T("Si aciertan tu código, tú también puntúas: nadie gana escondiendo pistas. Al final gana quien más puntos tenga.", "Si encerten el teu codi, tu també puntues: ningú guanya amagant pistes. Al final guanya qui més punts tingui.", "If they guess it, you score too: nobody wins by hiding clues. Most points at the end wins.")],
    scene: (ctx) => lookup(ctx, {
      label: T("¿Cuántos sois?", "Quants sou?", "How many players?"), min: 2, max: 10, value: 4,
      rows: (count) => [
        [T("Turnos por ronda", "Torns per ronda", "Turns per round"), String(count)],
        [T("Códigos en cada turno", "Codis a cada torn", "Codes each turn"), String(count - 1)],
        [T("Puntos según el intento", "Punts segons l'intent", "Points by try"), stepList(GUESS_POINTS)],
        [T("Para cada autor de código", "Per a cada autor de codi", "For each coder"), "+2"],
        [T("Máximo por persona y ronda", "Màxim per persona i ronda", "Most one person can score per round"), String(10 + 2 * (count - 1))]
      ]
    })
  },
  {
    tab: T("Trucos", "Trucs", "Tricks"),
    title: T("Códigos que se entienden", "Codis que s'entenen", "Codes people understand"),
    body: [T("Tres ideas para cuando te quedes en blanco.", "Tres idees per quan et quedis en blanc.", "Three ideas for when you draw a blank.")],
    scene: (ctx) => tabs(ctx, [
      { icon: "📖", label: T("Trama", "Trama", "Plot"), points: [T("Cuenta la historia en orden: 🎈🏠☁️ para Up.", "Explica la història en ordre: 🎈🏠☁️ per a Up.", "Tell the story in order: 🎈🏠☁️ for Up.")] },
      { icon: "🔤", label: T("Título", "Títol", "Title"), points: [T("Traduce las palabras del título, pero recuerda que puede sonar distinto en otro idioma.", "Tradueix les paraules del títol, però recorda que pot sonar diferent en un altre idioma.", "Translate the words in the title, but remember it may differ in another language.")] },
      { icon: "🎭", label: T("Personajes", "Personatges", "Characters"), points: [T("Pon a los protagonistas juntos: 🧌👸🐉 para Shrek.", "Posa els protagonistes junts: 🧌👸🐉 per a Shrek.", "Put the main characters together: 🧌👸🐉 for Shrek.")] }
    ])
  }
];

export const quiz = [
  { q: T("Quien adivina acierta al segundo intento. ¿Cuánto gana el líder?", "Qui endevina encerta al segon intent. Quant guanya el líder?", "The guesser gets it on the second try. How much does the leader score?"),
    options: [T("7", "7", "7"), T("2", "2", "2"), T("0", "0", "0")], answer: 1,
    why: T("El líder también escribe un código, así que gana 2 como el resto.", "El líder també escriu un codi, així que guanya 2 com la resta.", "The leader writes a code too, so they get 2 like the rest.") },
  { q: T("¿Puedes escribir «🚢 1912»?", "Pots escriure «🚢 1912»?", "Can you write “🚢 1912”?"),
    options: [T("Sí", "Sí", "Yes"), T("No, solo emojis", "No, només emojis", "No, emojis only")], answer: 1,
    why: T("El código solo puede contener emojis.", "El codi només pot contenir emojis.", "The code can only contain emojis.") }
];
