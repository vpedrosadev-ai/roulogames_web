import { T, button, h, playingCard, resetButton, row, scene, tabs } from "../guide-kit.js";

const COLUMNS = 4;
// Igual que buildBelowZeroDeck() en belowzero-engine.js (lo comprueba el test).
export const DECK = Array.from({ length: 15 }, (_, index) => ({ value: index - 2, copies: index === 0 ? 5 : index === 2 ? 15 : 10 }));

const minus = (value) => String(value).replace("-", "−");
const toneOf = (value) => (value < 0 ? "ice" : value === 0 ? "cold" : value <= 4 ? "mild" : value <= 8 ? "warm" : "hot");
const sum = (cells) => cells.reduce((total, cell) => total + (cell?.up ? cell.v : 0), 0);

function draw() {
  let pick = Math.floor(Math.random() * 150);
  for (const { value, copies } of DECK) {
    if (pick < copies) return value;
    pick -= copies;
  }
  return 0;
}

const DECK_TEXT = {
  hint: T("Toca un valor para ver cuántas cartas hay.", "Toca un valor per veure quantes cartes hi ha.", "Tap a value to see how many cards there are."),
  info: T("Hay {copies} cartas de {value} entre las 150 del mazo.", "Hi ha {copies} cartes de {value} entre les 150 de la pila.", "There are {copies} cards worth {value} among the 150 in the deck."),
  best: T("El −2 es la mejor carta: resta puntos. Solo hay 5.", "El −2 és la millor carta: resta punts. Només n'hi ha 5.", "−2 is the best card: it takes points away. There are only 5.")
};

function deckScene(ctx) {
  return scene({ value: null }, (state, set) => {
    const item = DECK.find((entry) => entry.value === state.value);
    return {
      nodes: h("div", { class: "guide-hand" }, DECK.map(({ value }) => playingCard(minus(value), { tone: toneOf(value), key: `v${value}`, onclick: () => set({ value }) }))),
      say: !item ? ctx.t(DECK_TEXT.hint) : ctx.t(item.value === -2 ? DECK_TEXT.best : DECK_TEXT.info, { copies: item.copies, value: minus(item.value) }),
      tone: item && item.value <= 0 ? "good" : "info"
    };
  });
}

const TURN = {
  deck: T("Mazo", "Pila", "Deck"),
  discard: T("Descarte", "Descart", "Discard"),
  hand: T("Tu carta", "La teva carta", "Your card"),
  start: T("Tu turno: roba del mazo o coge la carta del descarte.", "El teu torn: roba de la pila o agafa la carta del descart.", "Your turn: draw from the deck or take the discard."),
  drawn: T("Has robado un {value}. Cámbialo por cualquiera de tus cartas, o descártalo y destapa una.", "Has robat un {value}. Canvia'l per qualsevol de les teves cartes, o descarta'l i destapa'n una.", "You drew a {value}. Swap it for any of your cards, or discard it and flip one."),
  taken: T("Coges el {value} del descarte: tienes que cambiarlo por una de tus cartas.", "Agafes el {value} del descart: l'has de canviar per una de les teves cartes.", "You take the {value} from the discard: you must swap it for one of your cards."),
  flip: T("Lo descartas. Ahora destapa una carta tapada.", "El descartes. Ara destapa una carta tapada.", "You discard it. Now flip a face-down card."),
  placed: T("Hecho. Ha salido un {value} al descarte. Tu suma visible: {sum}.", "Fet. Ha sortit un {value} al descart. La teva suma visible: {sum}.", "Done. A {value} went to the discard. Your visible total: {sum}."),
  flipped: T("Era un {value}. Tu suma visible: {sum}.", "Era un {value}. La teva suma visible: {sum}.", "It was a {value}. Your visible total: {sum}."),
  closed: T("¡Todo destapado! Has cerrado la ronda con {sum} puntos.", "Tot destapat! Has tancat la ronda amb {sum} punts.", "All flipped! You closed the round with {sum} points."),
  column: T("¡Columna de tres iguales! Desaparece entera. Tu suma visible: {sum}.", "Columna de tres iguals! Desapareix sencera. La teva suma visible: {sum}.", "Three of a kind in a column! It all disappears. Your visible total: {sum}."),
  throw: T("Descartar y destapar", "Descartar i destapar", "Discard and flip"),
  down: T("Carta tapada {n}", "Carta tapada {n}", "Face-down card {n}")
};

function clearColumns(cells) {
  const next = [...cells];
  for (let column = 0; column < COLUMNS; column += 1) {
    const indexes = [0, 1, 2].map((line) => column + line * COLUMNS);
    if (indexes.every((index) => next[index]?.up && next[index].v === next[indexes[0]].v)) indexes.forEach((index) => { next[index] = null; });
  }
  return next;
}

// La misma mesa sirve para practicar turnos libres y para montar una columna.
function tableScene(ctx, initial) {
  return scene(initial, (state, set, reset) => {
    const closed = state.cells.every((cell) => !cell || cell.up);
    const holding = state.held !== null;
    const finish = (cells, message, value, discard) => {
      const next = clearColumns(cells);
      const gone = cells.find((cell, index) => cell && !next[index]);
      // Como en el juego, la columna retirada queda encima del descarte.
      set({ cells: next, discard: gone ? gone.v : discard, held: null, from: "", mode: "", last: { text: gone ? TURN.column : message, value } });
    };
    const tap = (index) => {
      const cell = state.cells[index];
      const cells = [...state.cells];
      if (state.mode === "flip") {
        cells[index] = { ...cell, up: true };
        finish(cells, TURN.flipped, cell.v, state.discard);
      } else {
        cells[index] = { v: state.held, up: true };
        finish(cells, TURN.placed, cell.v, cell.v);
      }
    };
    const message = closed ? TURN.closed : state.mode === "flip" ? TURN.flip : state.from === "deck" ? TURN.drawn : state.from === "discard" ? TURN.taken : state.last?.text || TURN.start;
    return {
      nodes: [
        h("div", { class: "guide-piles" },
          h("figure", {}, playingCard("", { down: true, key: "deck", label: ctx.t(TURN.deck), disabled: holding || closed || state.mode === "flip", onclick: () => set({ held: draw(), from: "deck" }) }), h("figcaption", { text: ctx.t(TURN.deck) })),
          h("figure", {}, state.from === "discard" ? playingCard("", { gone: true }) : playingCard(minus(state.discard), { tone: toneOf(state.discard), key: "discard", disabled: holding || closed || state.mode === "flip", onclick: () => set({ held: state.discard, from: "discard" }) }), h("figcaption", { text: ctx.t(TURN.discard) })),
          holding && state.mode !== "flip" ? h("figure", { class: "is-held" }, playingCard(minus(state.held), { tone: toneOf(state.held) }), h("figcaption", { text: ctx.t(TURN.hand) })) : null),
        h("div", { class: "guide-grid-cards" }, state.cells.map((cell, index) => (cell
          ? playingCard(minus(cell.v), { down: !cell.up, tone: cell.up ? toneOf(cell.v) : "", key: `cell-${index}`, label: cell.up ? undefined : ctx.t(TURN.down, { n: index + 1 }), disabled: closed || !holding && state.mode !== "flip" || state.mode === "flip" && cell.up, onclick: () => tap(index) })
          : playingCard("", { gone: true })))),
        row(
          state.from === "deck" && state.mode !== "flip" && !closed ? button(ctx.t(TURN.throw), () => set({ discard: state.held, held: null, from: "", mode: "flip" }), { key: "throw" }) : null,
          resetButton(ctx, reset))
      ],
      say: ctx.t(message, { value: minus(state.held ?? state.last?.value ?? 0), sum: minus(sum(state.cells)) }),
      tone: closed || message === TURN.column ? "good" : "info"
    };
  });
}

const freeTable = () => ({
  cells: Array.from({ length: 12 }, (_, index) => ({ v: draw(), up: index === 1 || index === 6 })),
  discard: 3, held: null, from: "", mode: "", last: null
});

const columnTable = () => ({
  cells: [4, 9, 1, 6, 5, 9, 0, 2, 8, 11, 3, 7].map((v, index) => ({ v, up: [1, 5, 9, 2].includes(index) })),
  discard: 9, held: null, from: "", mode: "", last: null
});

const CLOSE = {
  you: T("Tú cierras con", "Tu tanques amb", "You close with"),
  rival: T("El mejor rival tiene", "El millor rival té", "The best rival has"),
  safe: T("Nadie te iguala ni te gana: te apuntas {score}.", "Ningú t'iguala ni et guanya: t'apuntes {score}.", "Nobody ties or beats you: you score {score}."),
  doubled: T("Un rival te iguala o tiene menos: tus puntos se doblan y te apuntas {score}.", "Un rival t'iguala o en té menys: els teus punts es doblen i t'apuntes {score}.", "A rival ties you or has less: your points double and you score {score}."),
  zero: T("Un rival tiene igual o menos, pero con 0 o negativo no se dobla: te apuntas {score}.", "Un rival en té igual o menys, però amb 0 o negatiu no es dobla: t'apuntes {score}.", "A rival ties or beats you, but 0 or less is never doubled: you score {score}.")
};

function closeScene(ctx) {
  return scene({ you: 9, rival: 7 }, (state, set) => {
    const beaten = state.rival <= state.you;
    const doubled = beaten && state.you > 0;
    const stepper = (id, label) => h("div", { class: "guide-stepper" }, h("span", { text: ctx.t(label) }),
      button("−", () => set({ [id]: Math.max(-6, state[id] - 1) }), { key: `${id}-less` }), h("strong", { text: minus(state[id]) }), button("+", () => set({ [id]: Math.min(40, state[id] + 1) }), { key: `${id}-more` }));
    return {
      nodes: [stepper("you", CLOSE.you), stepper("rival", CLOSE.rival)],
      say: ctx.t(doubled ? CLOSE.doubled : beaten ? CLOSE.zero : CLOSE.safe, { score: minus(doubled ? state.you * 2 : state.you) }),
      tone: doubled ? "bad" : "good"
    };
  });
}

export const steps = [
  {
    tab: T("Objetivo", "Objectiu", "Goal"),
    title: T("Cuanto más frío, mejor", "Com més fred, millor", "The colder, the better"),
    body: [
      T("Tienes 12 cartas tapadas y quieres que sumen lo menos posible. Ni tú sabes cuáles son.", "Tens 12 cartes tapades i vols que sumin el mínim possible. Ni tu saps quines són.", "You have 12 face-down cards and want the lowest total. Not even you know what they are."),
      T("Las cartas van del −2 al 12. Gana quien menos puntos tenga al final de la partida.", "Les cartes van del −2 al 12. Guanya qui menys punts tingui al final de la partida.", "Cards run from −2 to 12. Whoever has the fewest points at the end of the game wins.")
    ],
    scene: deckScene
  },
  {
    tab: T("Tu turno", "El teu torn", "Your turn"),
    title: T("Juega unos turnos de prueba", "Juga uns torns de prova", "Play a few practice turns"),
    body: [
      T("Al empezar cada uno destapa dos cartas. La primera ronda la abre quien tenga la suma visible más alta; las siguientes, quien cerró la anterior.", "En començar cadascú destapa dues cartes. La primera ronda l'obre qui tingui la suma visible més alta; les següents, qui va tancar l'anterior.", "Everyone starts by flipping two cards. The highest visible total opens the first round; after that, whoever closed the previous one."),
      T("En tu turno haces una sola cosa: cambiar una carta, tapada o no, o destapar una. Esta mesa funciona de verdad.", "Al teu torn fas una sola cosa: canviar una carta, tapada o no, o destapar-ne una. Aquesta taula funciona de debò.", "On your turn you do one thing: swap a card, face down or not, or flip one. This table really works.")
    ],
    tip: T("una carta tapada vale unos 5 puntos de media. Cambia a ciegas solo si lo que tienes en la mano es claramente mejor.", "una carta tapada val uns 5 punts de mitjana. Canvia a cegues només si el que tens a la mà és clarament millor.", "a face-down card is worth about 5 on average. Swap blind only when the card in your hand is clearly better."),
    scene: (ctx) => tableScene(ctx, freeTable)
  },
  {
    tab: T("Columnas", "Columnes", "Columns"),
    title: T("Tres iguales en vertical se esfuman", "Tres iguals en vertical s'esfumen", "Three in a column vanish"),
    body: [
      T("Si las tres cartas de una columna son iguales y están destapadas, la columna desaparece y no suma nada.", "Si les tres cartes d'una columna són iguals i estan destapades, la columna desapareix i no suma res.", "If all three cards in a column match and are face up, the column disappears and scores nothing."),
      T("Por eso a veces conviene coger una carta alta. Aquí tienes dos 9 en la segunda columna y otro 9 en el descarte: cógelo y ponlo sobre el 11.", "Per això de vegades convé agafar una carta alta. Aquí tens dos 9 a la segona columna i un altre 9 al descart: agafa'l i posa'l sobre l'11.", "That is why a high card is sometimes worth taking. You have two 9s in the second column and another 9 in the discard: take it and place it on the 11.")
    ],
    scene: (ctx) => tableScene(ctx, columnTable)
  },
  {
    tab: T("Cerrar", "Tancar", "Closing"),
    title: T("Cerrar tiene riesgo", "Tancar té risc", "Closing is risky"),
    body: [
      T("Cuando alguien destapa todas sus cartas, los demás juegan un último turno, se destapa todo y se suma.", "Quan algú destapa totes les seves cartes, els altres juguen un últim torn, es destapa tot i se suma.", "When someone has flipped all their cards, everyone else gets one last turn, then everything is flipped and added up."),
      T("Quien cierra debe tener la puntuación más baja en solitario. Si alguien le iguala o le gana, sus puntos de la ronda se doblan.", "Qui tanca ha de tenir la puntuació més baixa en solitari. Si algú l'iguala o el guanya, els seus punts de la ronda es doblen.", "Whoever closes must have the lowest score alone. If anyone ties or beats them, their points for the round double.")
    ],
    scene: closeScene
  },
  {
    tab: T("Final", "Final", "The end"),
    title: T("Cuándo acaba la partida", "Quan s'acaba la partida", "When the game ends"),
    body: [T("Se juegan rondas hasta que alguien llega al límite de puntos que elegisteis en la sala. Entonces gana quien menos tenga.", "Es juguen rondes fins que algú arriba al límit de punts que vau triar a la sala. Llavors guanya qui menys en tingui.", "You play rounds until someone reaches the points limit you chose in the room. Then the lowest total wins.")],
    scene: (ctx) => tabs(ctx, [
      { icon: "⚡", label: T("Límite 50", "Límit 50", "Limit 50"), points: [
        T("Partida corta. Un cierre fallido puede decidirla.", "Partida curta. Un tancament fallit la pot decidir.", "A short game. One bad close can decide it."),
        T("Ideal para aprender o si sois muchos.", "Ideal per aprendre o si sou molts.", "Great for learning or for big groups.")
      ] },
      { icon: "🏔️", label: T("Límite 100", "Límit 100", "Limit 100"), points: [
        T("Partida completa, con tiempo para remontar.", "Partida completa, amb temps per remuntar.", "The full game, with time to come back."),
        T("Fíjate en los totales: a veces interesa cerrar pronto para que alguien llegue al límite.", "Fixa't en els totals: de vegades interessa tancar aviat perquè algú arribi al límit.", "Watch the totals: closing early can push someone over the limit.")
      ] },
      { icon: "📵", label: T("Si alguien se va", "Si algú se'n va", "If someone leaves"), points: [
        T("Entrando con el mismo nombre se recuperan las cartas y los puntos.", "Entrant amb el mateix nom es recuperen les cartes i els punts.", "Joining again with the same name restores your cards and points."),
        T("Si alguien lleva un minuto sin conexión, el anfitrión puede saltar su turno.", "Si algú fa un minut que no té connexió, l'amfitrió pot saltar-li el torn.", "If someone has been offline for a minute, the host can skip their turn.")
      ] }
    ])
  }
];

export const quiz = [
  { q: T("Robas un 10 del mazo y no te gusta. ¿Qué haces?", "Robes un 10 de la pila i no t'agrada. Què fas?", "You draw a 10 from the deck and do not like it. What do you do?"),
    options: [T("Descartarlo y pasar", "Descartar-lo i passar", "Discard it and pass"), T("Descartarlo y destapar una de las tuyas", "Descartar-lo i destapar-ne una de les teves", "Discard it and flip one of yours"), T("Robar otra", "Robar-ne una altra", "Draw another one")], answer: 1,
    why: T("No se puede pasar: si descartas lo robado, destapas una carta tapada.", "No es pot passar: si descartes el que has robat, destapes una carta tapada.", "You cannot pass: if you discard the drawn card, you flip a face-down one.") },
  { q: T("Cierras con 6 puntos y otra persona también tiene 6. ¿Cuántos te apuntas?", "Tanques amb 6 punts i una altra persona també en té 6. Quants te n'apuntes?", "You close with 6 points and someone else has 6 too. How many do you score?"),
    options: [T("6", "6", "6"), T("0", "0", "0"), T("12", "12", "12")], answer: 2,
    why: T("El empate también penaliza a quien cierra: 6 × 2 = 12.", "L'empat també penalitza qui tanca: 6 × 2 = 12.", "A tie also punishes whoever closes: 6 × 2 = 12.") },
  { q: T("¿Tres cartas iguales en una fila horizontal desaparecen?", "Tres cartes iguals en una fila horitzontal desapareixen?", "Do three equal cards in a horizontal row disappear?"),
    options: [T("Sí", "Sí", "Yes"), T("No, solo en columna", "No, només en columna", "No, only in a column")], answer: 1,
    why: T("Solo cuentan las columnas de tres.", "Només compten les columnes de tres.", "Only columns of three count.") }
];
