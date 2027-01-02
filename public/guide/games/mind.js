import { T, button, h, lookup, people, person, playingCard, resetButton, row, scene, tabs } from "../guide-kit.js";

// Igual que MIND_SETUP_BY_PLAYERS y MIND_LEVEL_REWARDS en mind-engine.js (lo comprueba el test).
export const SETUP = { 2: [12, 2], 3: [10, 3], 4: [8, 4], 5: [7, 5], 6: [6, 6] };
export const REWARDS = { 2: "star", 3: "life", 5: "star", 6: "life", 8: "star", 9: "life" };

const YOU = T("Tú", "Tu", "You");
const PLAY = {
  pile: T("Pila", "Pila", "Pile"),
  lives: T("Vidas: {hearts}", "Vides: {hearts}", "Lives: {hearts}"),
  play: T("Jugar mi {card}", "Jugar el meu {card}", "Play my {card}"),
  wait: T("Esperar…", "Esperar…", "Wait…"),
  start: T("Nivel 2: dos cartas cada uno. La pila está vacía y tu carta más baja es el {card}. ¿La juegas ya?", "Nivell 2: dues cartes cadascú. La pila és buida i la teva carta més baixa és el {card}. La jugues ja?", "Level 2: two cards each. The pile is empty and your lowest card is {card}. Do you play it now?"),
  good: T("¡Bien! {name}: {card}. Nadie tenía una más baja.", "Bé! {name}: {card}. Ningú en tenia una de més baixa.", "Nice! {name}: {card}. Nobody had a lower one."),
  bad: T("¡Error! {name}: {card}, pero alguien tenía {missed}. Se descarta y perdéis una vida.", "Error! {name}: {card}, però algú tenia {missed}. Es descarta i perdeu una vida.", "Mistake! {name}: {card}, but someone had {missed}. It is discarded and you lose a life."),
  win: T("¡Nivel superado! Todas las cartas están en la pila.", "Nivell superat! Totes les cartes són a la pila.", "Level complete! Every card is on the pile."),
  lose: T("Sin vidas: se acaba la partida para todos.", "Sense vides: s'acaba la partida per a tothom.", "No lives left: the game is over for everyone."),
  cards: T("{count} cartas", "{count} cartes", "{count} cards")
};

function playScene(ctx) {
  const deal = () => {
    const pool = Array.from({ length: 100 }, (_, index) => index + 1);
    const take = () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    const pair = () => [take(), take()].sort((a, b) => a - b);
    return { hands: [pair(), pair(), pair()], pile: 0, lives: 3, last: null };
  };
  return scene(deal, (state, set, reset) => {
    const names = [ctx.t(YOU), "Leo", "Mar"];
    const left = state.hands.flat().length;
    const over = !left || state.lives <= 0;
    const mine = state.hands[0][0];
    const play = (who) => {
      const card = state.hands[who][0];
      const missed = state.hands.flat().filter((value) => value < card).sort((a, b) => a - b);
      set({
        hands: state.hands.map((hand) => hand.filter((value) => value > card)),
        pile: card, lives: state.lives - (missed.length ? 1 : 0), last: { name: names[who], card, missed: missed.join(", ") }
      });
    };
    const others = [1, 2].filter((who) => state.hands[who].length).sort((a, b) => state.hands[a][0] - state.hands[b][0]);
    const message = state.lives <= 0 ? PLAY.lose : !left ? PLAY.win : !state.last ? PLAY.start : state.last.missed ? PLAY.bad : PLAY.good;
    return {
      nodes: [
        people([1, 2].map((who) => person({ emoji: who === 1 ? "🐻" : "🐸", name: names[who], note: ctx.t(PLAY.cards, { count: state.hands[who].length }) }))),
        h("div", { class: "guide-piles" }, h("figure", {}, playingCard(state.pile || "—", { tone: "accent" }), h("figcaption", { text: ctx.t(PLAY.pile) })),
          ...state.hands[0].map((card, index) => h("figure", {}, playingCard(card, { tone: index ? "" : "mild" }), h("figcaption", { text: ctx.t(YOU) })))),
        h("p", { class: "guide-note", text: ctx.t(PLAY.lives, { hearts: "❤️".repeat(state.lives) || "0" }) }),
        row(
          !over && mine ? button(ctx.t(PLAY.play, { card: mine }), () => play(0), { key: "play", kind: "primary" }) : null,
          !over && others.length ? button(ctx.t(PLAY.wait), () => play(others[0]), { key: "wait" }) : null,
          resetButton(ctx, reset))
      ],
      say: ctx.t(message, { card: state.last?.card ?? mine, name: state.last?.name, missed: state.last?.missed }),
      tone: message === PLAY.win || message === PLAY.good ? "good" : message === PLAY.start ? "info" : "bad"
    };
  });
}

const STAR = {
  propose: T("✦ Proponer estrella", "✦ Proposar estrella", "✦ Propose a star"),
  yes: T("Leo y Mar dicen que sí", "En Leo i la Mar diuen que sí", "Leo and Mar say yes"),
  no: T("Mar dice que no", "La Mar diu que no", "Mar says no"),
  start: T("Tienes el 48 y la pila va por el 41. ¿Quién sabe? Propón una estrella.", "Tens el 48 i la pila va pel 41. Qui ho sap? Proposa una estrella.", "You hold 48 and the pile is at 41. Who knows? Propose a star."),
  voting: T("Las jugadas se paran mientras se vota. Hace falta que todos digan que sí.", "Les jugades s'aturen mentre es vota. Cal que tothom digui que sí.", "Play stops during the vote. Everyone has to say yes."),
  used: T("Cada uno descarta boca arriba su carta más baja: 44, 46 y 48. Ahora sabéis mucho más.", "Cadascú descarta cap amunt la seva carta més baixa: 44, 46 i 48. Ara sabeu molt més.", "Everyone discards their lowest card face up: 44, 46 and 48. Now you know a lot more."),
  refused: T("Basta un «no» para cancelarla. La estrella no se gasta y el juego sigue.", "N'hi ha prou amb un «no» per cancel·lar-la. L'estrella no es gasta i el joc continua.", "A single “no” cancels it. The star is not spent and play goes on.")
};

function starScene(ctx) {
  const hands = [["🙂", ctx.t(YOU), 48, 90], ["🐻", "Leo", 44, 71], ["🐸", "Mar", 46, 83]];
  return scene({ phase: "start" }, (state, set, reset) => ({
    nodes: [
      h("div", { class: "guide-hands" }, hands.map(([emoji, name, low, high], index) => h("div", { class: "guide-hand-row" },
        h("strong", {}, `${emoji} ${name}`),
        playingCard(low, { down: index > 0 && state.phase !== "used", tone: state.phase === "used" ? "accent" : "" }),
        playingCard(high, { down: index > 0 })))),
      row(
        state.phase === "start" ? button(ctx.t(STAR.propose), () => set({ phase: "voting" }), { key: "star", kind: "primary" }) : null,
        state.phase === "voting" ? [button(ctx.t(STAR.yes), () => set({ phase: "used" }), { key: "yes" }), button(ctx.t(STAR.no), () => set({ phase: "refused" }), { key: "no" })] : null,
        ["used", "refused"].includes(state.phase) ? resetButton(ctx, reset) : null)
    ],
    say: ctx.t(STAR[state.phase]),
    tone: state.phase === "used" ? "good" : state.phase === "refused" ? "bad" : "info"
  }));
}

const NAMES = { star: T("estrella", "estrella", "star"), life: T("vida", "vida", "life") };

export const steps = [
  {
    tab: T("La idea", "La idea", "The idea"),
    title: T("De menor a mayor, sin hablar", "De menor a major, sense parlar", "Lowest to highest, without talking"),
    body: [
      T("Jugáis todos juntos contra el juego. Cada uno tiene cartas del 1 al 100 que solo ve él, y hay que dejarlas en la pila en orden ascendente.", "Jugueu tots junts contra el joc. Cadascú té cartes de l'1 al 100 que només veu ell, i cal deixar-les a la pila en ordre ascendent.", "You all play together against the game. Each player holds cards from 1 to 100 that only they can see, and they must go on the pile in ascending order."),
      T("No hay turnos ni pistas: juegas cuando sientes que te toca. Una carta baja pide prisa; una alta, paciencia.", "No hi ha torns ni pistes: jugues quan sents que et toca. Una carta baixa demana pressa; una d'alta, paciència.", "There are no turns and no hints: you play when it feels right. A low card calls for speed; a high one, patience.")
    ],
    tip: T("solo puedes jugar tu carta más baja, así que nunca hay que pensar cuál, sino cuándo.", "només pots jugar la teva carta més baixa, així que mai cal pensar quina, sinó quan.", "you can only play your lowest card, so the question is never which one, but when."),
    scene: playScene
  },
  {
    tab: T("Niveles", "Nivells", "Levels"),
    title: T("Cada nivel, una carta más", "Cada nivell, una carta més", "One more card each level"),
    body: [
      T("En el nivel 1 tenéis una carta cada uno; en el 5, cinco. Ganáis si superáis el último nivel.", "Al nivell 1 teniu una carta cadascú; al 5, cinc. Guanyeu si supereu l'últim nivell.", "In level 1 you have one card each; in level 5, five. You win by clearing the last level."),
      T("Un error cuesta una sola vida, aunque se descarten varias cartas. Sin vidas, perdéis todos.", "Un error costa una sola vida, encara que es descartin diverses cartes. Sense vides, perdeu tots.", "A mistake costs just one life, even if several cards are discarded. With no lives left, you all lose.")
    ],
    scene: (ctx) => lookup(ctx, {
      label: T("¿Cuántos sois?", "Quants sou?", "How many players?"), min: 2, max: 6, value: 4,
      rows: (count) => {
        const [levels, lives] = SETUP[count];
        const prizes = Object.entries(REWARDS).filter(([level]) => Number(level) <= levels);
        return [
          [T("Niveles", "Nivells", "Levels"), String(levels)],
          [T("Vidas al empezar", "Vides en començar", "Starting lives"), "❤️".repeat(lives)],
          [T("Estrellas al empezar", "Estrelles en començar", "Starting stars"), "✦"],
          [T("Premios al superar un nivel", "Premis en superar un nivell", "Rewards for clearing a level"), h("span", { class: "guide-steps" }, prizes.map(([level, prize]) => h("span", {}, h("small", { text: level }), `${prize === "star" ? "✦" : "❤️"} ${ctx.t(NAMES[prize])}`)))]
        ];
      }
    })
  },
  {
    tab: T("Estrellas", "Estrelles", "Stars"),
    title: T("El comodín: la estrella ninja", "El comodí: l'estrella ninja", "Your lifeline: the ninja star"),
    body: [
      T("Cuando nadie lo ve claro, cualquiera puede proponer gastar una estrella. Si aceptáis todos, cada uno descarta su carta más baja a la vista.", "Quan ningú ho veu clar, qualsevol pot proposar gastar una estrella. Si accepteu tots, cadascú descarta la seva carta més baixa a la vista.", "When nobody is sure, anyone can propose spending a star. If you all accept, everyone discards their lowest card face up."),
      T("La votación caduca a los 30 segundos. Podéis acumular hasta 3 estrellas.", "La votació caduca al cap de 30 segons. Podeu acumular fins a 3 estrelles.", "The vote expires after 30 seconds. You can hold up to 3 stars.")
    ],
    scene: starScene
  },
  {
    tab: T("Silencio", "Silenci", "Silence"),
    title: T("Qué vale y qué no", "Què val i què no", "What is allowed"),
    body: [T("La gracia está en sincronizarse de verdad. Poneos de acuerdo en esto antes de empezar.", "La gràcia és sincronitzar-se de debò. Poseu-vos d'acord en això abans de començar.", "The fun is in truly syncing up. Agree on this before you start.")],
    scene: (ctx) => tabs(ctx, [
      { icon: "✅", label: T("Vale", "Val", "Allowed"), points: [
        T("Miraros, respirar hondo y concentraros.", "Mirar-vos, respirar fondo i concentrar-vos.", "Looking at each other, breathing deeply and focusing."),
        T("Pulsar «✋ Resincronizar» para parar la partida y volver a concentraros.", "Prémer «✋ Resincronitzar» per aturar la partida i tornar-vos a concentrar.", "Pressing “✋ Resync” to pause the game and refocus."),
        T("Comentar la jugada entre niveles.", "Comentar la jugada entre nivells.", "Talking about it between levels.")
      ] },
      { icon: "🚫", label: T("No vale", "No val", "Not allowed"), points: [
        T("Decir números o «la mía es alta».", "Dir números o «la meva és alta».", "Saying numbers, or “mine is high”."),
        T("Contar en voz alta o marcar el ritmo.", "Comptar en veu alta o marcar el ritme.", "Counting aloud or tapping a rhythm."),
        T("Gestos o caras con significado pactado.", "Gestos o cares amb un significat pactat.", "Gestures or faces with an agreed meaning.")
      ] }
    ])
  }
];

export const quiz = [
  { q: T("Juegas el 50 y dos personas tenían el 42 y el 47. ¿Cuántas vidas perdéis?", "Jugues el 50 i dues persones tenien el 42 i el 47. Quantes vides perdeu?", "You play 50 and two people had 42 and 47. How many lives do you lose?"),
    options: [T("Una", "Una", "One"), T("Dos", "Dues", "Two"), T("Ninguna", "Cap", "None")], answer: 0,
    why: T("Un error siempre cuesta una vida. El 42 y el 47 se descartan.", "Un error sempre costa una vida. El 42 i el 47 es descarten.", "A mistake always costs one life. 42 and 47 are discarded.") },
  { q: T("¿Cuándo te toca jugar?", "Quan et toca jugar?", "When is it your turn?"),
    options: [T("Después de quien tienes a la derecha", "Després de qui tens a la dreta", "After the player on your right"), T("Cuando creas que tu carta es la siguiente", "Quan creguis que la teva carta és la següent", "When you believe your card is next")], answer: 1,
    why: T("No hay turnos: todo es intuición compartida.", "No hi ha torns: tot és intuïció compartida.", "There are no turns: it is all shared intuition.") },
  { q: T("Se pierde la última vida justo al jugar la última carta del último nivel. ¿Ganáis?", "Es perd l'última vida just en jugar l'última carta de l'últim nivell. Guanyeu?", "You lose your last life on the very last card of the last level. Do you win?"),
    options: [T("Sí", "Sí", "Yes"), T("No", "No", "No")], answer: 1,
    why: T("Quedarse sin vidas siempre tiene prioridad.", "Quedar-se sense vides sempre té prioritat.", "Running out of lives always comes first.") }
];
