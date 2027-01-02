import { T, button, h, lookup, resetButton, row, scene, tabs } from "../guide-kit.js";

const WORD = T("TREN", "TREN", "TRAIN");

const VIEW = {
  active: T("Quien adivina", "Qui endevina", "The guesser"),
  team: T("El resto del equipo", "La resta de l'equip", "Everyone else"),
  sayActive: T("No ve la palabra. Espera las pistas y se prepara para adivinar.", "No veu la paraula. Espera les pistes i es prepara per endevinar.", "Cannot see the word. They wait for clues and get ready to guess."),
  sayTeam: T("Todos ven la palabra y cada uno escribe una pista en secreto.", "Tothom veu la paraula i cadascú escriu una pista en secret.", "They all see the word, and each writes one clue in secret.")
};

function viewScene(ctx) {
  return scene({ active: false }, (state, set) => ({
    nodes: [
      row(button(ctx.t(VIEW.team), () => set({ active: false }), { key: "team", kind: "tab", pressed: !state.active }), button(ctx.t(VIEW.active), () => set({ active: true }), { key: "active", kind: "tab", pressed: state.active })),
      h("div", { class: "guide-phone" }, h("small", { text: ctx.t(state.active ? VIEW.active : VIEW.team) }), h("strong", { text: state.active ? "? ? ?" : ctx.t(WORD) }))
    ],
    say: ctx.t(state.active ? VIEW.sayActive : VIEW.sayTeam)
  }));
}

const STATION = T("estación", "estació", "station");
const CARRIAGE = T("vagón", "vagó", "carriage");
const PLURAL = T("trenes", "trens", "trains");
const CLUES = {
  ask: T("La palabra es {word}. Los demás ya han escrito. ¿Qué pista das tú?", "La paraula és {word}. Els altres ja han escrit. Quina pista dones tu?", "The word is {word}. The others have written theirs. Which clue do you give?"),
  you: T("Tú", "Tu", "You"),
  duplicate: T("Leo también escribió «{clue}»: se borran las dos y solo quedan dos pistas.", "En Leo també ha escrit «{clue}»: s'esborren totes dues i només queden dues pistes.", "Leo also wrote “{clue}”: both are removed and only two clues are left."),
  variant: T("«{clue}» es casi la palabra secreta: se anula por ser una variante.", "«{clue}» és gairebé la paraula secreta: s'anul·la perquè n'és una variant.", "“{clue}” is almost the secret word: it is cancelled as a variant."),
  good: T("¡Única y útil! Llegan las cuatro pistas a quien adivina.", "Única i útil! Arriben les quatre pistes a qui endevina.", "Unique and useful! All four clues reach the guesser.")
};

function clueScene(ctx) {
  const options = [STATION, CARRIAGE, PLURAL];
  const team = [["🐻", "Leo", STATION], ["🐸", "Mar", T("vía", "via", "track")], ["🦉", "Pau", T("billete", "bitllet", "ticket")]];
  return scene({ pick: -1 }, (state, set, reset) => {
    const picked = options[state.pick];
    const all = [...team, ...(picked ? [["🙂", ctx.t(CLUES.you), picked]] : [])];
    const removed = (clue) => picked && (picked === STATION && clue === STATION || clue === PLURAL);
    return {
      nodes: [
        h("div", { class: "guide-clue-cards" }, all.map(([emoji, name, clue]) => h("div", { class: `guide-clue ${removed(clue) ? "is-removed" : ""}` }, h("small", {}, `${emoji} ${name}`), h("strong", { text: picked ? ctx.t(clue) : "•••" })))),
        row(...(picked ? [resetButton(ctx, reset)] : options.map((option, index) => button(ctx.t(option), () => set({ pick: index }), { key: `clue-${index}` }))))
      ],
      say: !picked ? ctx.t(CLUES.ask, { word: ctx.t(WORD) }) : ctx.t([CLUES.duplicate, CLUES.good, CLUES.variant][state.pick], { clue: ctx.t(picked) }),
      tone: !picked ? "info" : state.pick === 1 ? "good" : "bad"
    };
  });
}

const GUESS = {
  ask: T("Te toca adivinar. ¿Qué dices?", "Et toca endevinar. Què dius?", "Your turn to guess. What do you say?"),
  retry: T("No es «{guess}». El equipo escribe otra pista y se añade la más repetida: «vagón». Te queda un intento.", "No és «{guess}». L'equip escriu una altra pista i s'hi afegeix la més repetida: «vagó». Et queda un intent.", "It is not “{guess}”. The team writes another clue and the most repeated one is added: “carriage”. One try left."),
  right: T("¡Correcto! Un punto para todo el equipo.", "Correcte! Un punt per a tot l'equip.", "Correct! One point for the whole team."),
  lost: T("Segundo fallo: la palabra se pierde, pero no se restan puntos.", "Segon error: la paraula es perd, però no es resten punts.", "Second miss: the word is lost, but no points are taken away."),
  passed: T("Has pasado: la ronda se gasta sin punto.", "Has passat: la ronda es gasta sense punt.", "You passed: the round is used up with no point."),
  pass: T("Pasar", "Passar", "Pass")
};

function guessScene(ctx) {
  const options = [T("avión", "avió", "plane"), T("metro", "metro", "underground"), T("tren", "tren", "train")];
  return scene({ tries: [], end: "" }, (state, set, reset) => {
    const clues = [T("vía", "via", "track"), T("billete", "bitllet", "ticket"), ...(state.tries.length ? [CARRIAGE] : [])];
    const choose = (index) => {
      const tries = [...state.tries, index];
      set({ tries, end: index === 2 ? "right" : tries.length >= 2 ? "lost" : "" });
    };
    return {
      nodes: [
        h("div", { class: "guide-clue-cards" }, clues.map((clue) => h("div", { class: "guide-clue" }, h("strong", { text: ctx.t(clue) })))),
        row(...(state.end ? [resetButton(ctx, reset)] : [...options.map((option, index) => button(ctx.t(option), () => choose(index), { key: `guess-${index}`, disabled: state.tries.includes(index) })), button(ctx.t(GUESS.pass), () => set({ end: "passed" }), { key: "pass", kind: "quiet" })]))
      ],
      say: ctx.t(state.end ? GUESS[state.end] : state.tries.length ? GUESS.retry : GUESS.ask, { guess: state.tries.length ? ctx.t(options[state.tries[0]]) : "" }),
      tone: state.end === "right" ? "good" : state.end || state.tries.length ? "bad" : "info"
    };
  });
}

export const steps = [
  {
    tab: T("Objetivo", "Objectiu", "Goal"),
    title: T("Todos ayudáis a una persona", "Tots ajudeu una persona", "Everyone helps one person"),
    body: [
      T("Es cooperativo: ganáis o perdéis puntos juntos. En cada ronda una persona adivina y las demás le dan pistas.", "És cooperatiu: guanyeu o perdeu punts junts. A cada ronda una persona endevina i les altres li donen pistes.", "It is cooperative: you succeed or fail together. Each round one person guesses and the rest give clues."),
      T("El papel va rotando. Mira qué ve cada lado.", "El paper va rotant. Mira què veu cada costat.", "The role rotates. See what each side sees.")
    ],
    scene: viewScene
  },
  {
    tab: T("Pistas", "Pistes", "Clues"),
    title: T("Una palabra, y que sea original", "Una paraula, i que sigui original", "One word, and make it original"),
    body: [
      T("Las pistas son de una sola palabra. Antes de enseñarlas, la app borra las repetidas y las que se parecen demasiado a la palabra secreta.", "Les pistes són d'una sola paraula. Abans d'ensenyar-les, l'app esborra les repetides i les que s'assemblen massa a la paraula secreta.", "Clues are a single word. Before showing them, the app removes duplicates and any that are too close to the secret word."),
      T("Prueba las tres opciones.", "Prova les tres opcions.", "Try all three options.")
    ],
    tip: T("tu primera idea suele ser también la de los demás. La segunda ayuda más.", "la teva primera idea sol ser també la dels altres. La segona ajuda més.", "your first idea is usually everyone's first idea. The second one helps more."),
    scene: clueScene
  },
  {
    tab: T("Adivinar", "Endevinar", "Guessing"),
    title: T("Dos intentos y una pista extra", "Dos intents i una pista extra", "Two tries and an extra clue"),
    body: [
      T("Con las pistas que quedan, quien adivina escribe su respuesta. Si falla, el equipo da una pista más.", "Amb les pistes que queden, qui endevina escriu la seva resposta. Si falla, l'equip dona una pista més.", "With the clues that survive, the guesser types an answer. If it is wrong, the team gives one more clue."),
      T("Lo normal son dos intentos, pero al crear la sala podéis poner de 1 a 5.", "El normal són dos intents, però en crear la sala en podeu posar d'1 a 5.", "Two tries is standard, but you can set 1 to 5 when creating the room.")
    ],
    scene: guessScene
  },
  {
    tab: T("Partida", "Partida", "Setup"),
    title: T("¿Cuánto dura?", "Quant dura?", "How long is a game?"),
    body: [T("En el modo estándar cada persona adivina tres veces. Cada acierto es un punto; al final se ve cuántas habéis sacado.", "En el mode estàndard cada persona endevina tres vegades. Cada encert és un punt; al final es veu quantes n'heu tret.", "In standard mode everyone guesses three times. Each correct word is one point; at the end you see how many you got.")],
    scene: (ctx) => lookup(ctx, {
      label: T("¿Cuántos sois?", "Quants sou?", "How many players?"), min: 3, max: 7, value: 5,
      rows: (count) => [
        [T("Rondas", "Rondes", "Rounds"), String(count * 3)],
        [T("Pistas por ronda", "Pistes per ronda", "Clues per round"), String(count - 1)],
        [T("Puntuación máxima", "Puntuació màxima", "Maximum score"), String(count * 3)]
      ]
    })
  },
  {
    tab: T("Trucos", "Trucs", "Tricks"),
    title: T("Mejores pistas", "Millors pistes", "Better clues"),
    body: [T("Sin hablar entre vosotros: la coordinación se hace pensando como los demás.", "Sense parlar entre vosaltres: la coordinació es fa pensant com els altres.", "No talking: you coordinate by thinking like the others.")],
    scene: (ctx) => tabs(ctx, [
      { icon: "✍️", label: T("Dar pistas", "Donar pistes", "Giving clues"), points: [
        T("Sois pocos: atrévete con lo obvio, es más difícil coincidir.", "Sou pocs: atreveix-te amb el que és obvi, és més difícil coincidir.", "Small group: dare to be obvious, clashes are less likely."),
        T("Sois muchos: busca un ángulo raro, como un personaje o un lugar.", "Sou molts: busca un angle estrany, com un personatge o un lloc.", "Big group: find an odd angle, like a character or a place."),
        T("Si hay tiempo límite y no escribes, tu pista se pierde.", "Si hi ha temps límit i no escrius, la teva pista es perd.", "If there is a time limit and you do not write, your clue is lost.")
      ] },
      { icon: "🧠", label: T("Adivinar", "Endevinar", "Guessing"), points: [
        T("Si llegan pocas pistas, es que las obvias se han borrado. Piensa en cuáles faltan.", "Si arriben poques pistes, és que les òbvies s'han esborrat. Pensa quines falten.", "If few clues arrive, the obvious ones were removed. Think about what is missing."),
        T("Fallar no resta: arriésgate antes que pasar.", "Fallar no resta: arrisca't abans que passar.", "A miss costs nothing: guess rather than pass.")
      ] }
    ])
  }
];

export const quiz = [
  { q: T("Tres personas escriben la misma pista. ¿Cuántas ve quien adivina?", "Tres persones escriuen la mateixa pista. Quantes en veu qui endevina?", "Three people write the same clue. How many does the guesser see?"),
    options: [T("Una", "Una", "One"), T("Ninguna", "Cap", "None"), T("Las tres", "Totes tres", "All three")], answer: 1,
    why: T("Se borran todas las copias, no se deja una.", "S'esborren totes les còpies, no se'n deixa cap.", "Every copy is removed, not all but one.") },
  { q: T("¿Qué pista vale para CAMIÓN?", "Quina pista val per a CAMIÓ?", "Which clue is valid for TRUCK?"),
    options: [T("camiones", "camions", "trucks"), T("muy grande", "molt gran", "very big"), T("carga", "càrrega", "cargo")], answer: 2,
    why: T("La primera es una variante y la segunda tiene dos palabras.", "La primera és una variant i la segona té dues paraules.", "The first is a variant and the second is two words.") }
];
