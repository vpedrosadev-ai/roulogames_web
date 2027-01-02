import { T, button, h, lookup, people, person, resetButton, row, scene, tabs } from "../guide-kit.js";

// Máximo de impostores, igual que normalizeimpostorConfig() en server.js.
export const maxImpostors = (count) => Math.max(1, Math.floor((count - 1) / 2));

const CREW = T("Tripulante", "Tripulant", "Crew");
const IMPOSTOR = T("Impostor", "Impostor", "Impostor");
const WORD = T("PLAYA", "PLATJA", "BEACH");

const PHONE = {
  crew: T("Móvil de Ana", "Mòbil de l'Ana", "Ana's phone"),
  impostor: T("Móvil de Leo", "Mòbil d'en Leo", "Leo's phone"),
  hint: T("Pista para impostores", "Pista per a impostors", "Hint for impostors"),
  none: T("No conoces la palabra", "No coneixes la paraula", "You do not know the word"),
  clue: T("Pista: verano", "Pista: estiu", "Hint: summer"),
  sayCrew: T("Ana ve la palabra, pero no sabe quién es el impostor.", "L'Ana veu la paraula, però no sap qui és l'impostor.", "Ana sees the word, but does not know who the impostor is."),
  sayImpostor: T("Leo solo sabe que es el impostor. Con la pista activada tiene algo a lo que agarrarse.", "En Leo només sap que és l'impostor. Amb la pista activada té alguna cosa on agafar-se.", "Leo only knows they are the impostor. With hints on, they have something to work with.")
};

function phoneScene(ctx) {
  return scene({ view: "crew", hint: true }, (state, set) => {
    const spy = state.view === "impostor";
    return {
      nodes: [
        row(button(ctx.t(PHONE.crew), () => set({ view: "crew" }), { key: "crew", kind: "tab", pressed: !spy }), button(ctx.t(PHONE.impostor), () => set({ view: "impostor" }), { key: "impostor", kind: "tab", pressed: spy })),
        h("div", { class: `guide-phone ${spy ? "tone-red" : "tone-blue"}` }, h("small", { text: ctx.t(spy ? IMPOSTOR : CREW) }), h("strong", { text: spy ? "???" : ctx.t(WORD) }), spy ? h("span", { text: ctx.t(state.hint ? PHONE.clue : PHONE.none) }) : null),
        spy ? row(button(ctx.t(PHONE.hint), () => set({ hint: !state.hint }), { key: "hint", pressed: state.hint })) : null
      ],
      say: ctx.t(spy ? PHONE.sayImpostor : PHONE.sayCrew)
    };
  });
}

const CLUES = {
  next: T("🗣 Siguiente pista", "🗣 Següent pista", "🗣 Next clue"),
  start: T("La palabra es PLAYA. La app dice quién empieza; cada uno dice una pista en voz alta.", "La paraula és PLATJA. L'app diu qui comença; cadascú diu una pista en veu alta.", "The word is BEACH. The app says who starts; everyone says one clue out loud."),
  listen: T("{name} dice: «{clue}».", "{name} diu: «{clue}».", "{name} says: “{clue}”."),
  vote: T("Ya han hablado todos. ¿De quién sospechas? Tócalo para votar.", "Ja ha parlat tothom. De qui sospites? Toca'l per votar.", "Everyone has spoken. Who do you suspect? Tap them to vote."),
  right: T("¡Era Mar! «Bonito» vale para todo: no conocía la palabra. Gana la tripulación.", "Era la Mar! «Bonic» val per a tot: no coneixia la paraula. Guanya la tripulació.", "It was Mar! “Nice” fits anything: they did not know the word. The crew wins."),
  wrong: T("{name} era tripulante. El impostor era Mar: «bonito» vale para cualquier cosa.", "{name} era tripulant. L'impostor era la Mar: «bonic» val per a qualsevol cosa.", "{name} was crew. The impostor was Mar: “nice” could fit anything.")
};

function clueScene(ctx) {
  const cast = [
    { emoji: "🦊", name: "Ana", clue: T("arena", "sorra", "sand") }, { emoji: "🐻", name: "Leo", clue: T("toalla", "tovallola", "towel") },
    { emoji: "🐸", name: "Mar", clue: T("bonito", "bonic", "nice") }, { emoji: "🦉", name: "Pau", clue: T("olas", "onades", "waves") }
  ];
  return scene({ spoken: 0, vote: "" }, (state, set, reset) => {
    const ready = state.spoken === cast.length;
    const last = cast[state.spoken - 1];
    return {
      nodes: [
        people(cast.map((item, index) => person({
          ...item, note: index < state.spoken ? `«${ctx.t(item.clue)}»` : "…", out: state.vote === item.name,
          tone: state.vote ? (item.name === "Mar" ? "red" : "blue") : index === state.spoken - 1 && !ready ? "accent" : "",
          onclick: ready ? () => set({ vote: item.name }) : undefined, disabled: Boolean(state.vote)
        }))),
        row(!ready ? button(ctx.t(CLUES.next), () => set({ spoken: state.spoken + 1 }), { key: "next", kind: "primary" }) : resetButton(ctx, reset))
      ],
      say: state.vote ? ctx.t(state.vote === "Mar" ? CLUES.right : CLUES.wrong, { name: state.vote }) : ready ? ctx.t(CLUES.vote) : last ? ctx.t(CLUES.listen, { name: last.name, clue: ctx.t(last.clue) }) : ctx.t(CLUES.start),
      tone: !state.vote ? "info" : state.vote === "Mar" ? "good" : "bad"
    };
  });
}

const GUESS = {
  ask: T("Eres el impostor y has oído: arena, toalla, olas. ¿Qué palabra escribes?", "Ets l'impostor i has sentit: sorra, tovallola, onades. Quina paraula escrius?", "You are the impostor and heard: sand, towel, waves. Which word do you type?"),
  right: T("¡Exacto! Adivinar la palabra da la victoria inmediata a los impostores.", "Exacte! Endevinar la paraula dona la victòria immediata als impostors.", "Exactly! Guessing the word wins the game for the impostors on the spot."),
  wrong: T("No era esa: quedas eliminado en el acto. Solo arriésgate si lo tienes claro.", "No era aquesta: quedes eliminat a l'acte. Arrisca't només si ho tens clar.", "Not that one: you are out on the spot. Only risk it when you are sure.")
};

function guessScene(ctx) {
  const options = [T("PISCINA", "PISCINA", "POOL"), WORD, T("BARCO", "VAIXELL", "BOAT")];
  return scene({ pick: -1 }, (state, set, reset) => ({
    nodes: [
      row(options.map((option, index) => button(ctx.t(option), () => set({ pick: index }), { key: `word-${index}`, pressed: state.pick === index, disabled: state.pick >= 0 }))),
      state.pick >= 0 ? row(resetButton(ctx, reset)) : null
    ],
    say: ctx.t(state.pick < 0 ? GUESS.ask : state.pick === 1 ? GUESS.right : GUESS.wrong),
    tone: state.pick < 0 ? "info" : state.pick === 1 ? "good" : "bad"
  }));
}

export const steps = [
  {
    tab: T("Objetivo", "Objectiu", "Goal"),
    title: T("Una palabra que no todos conocen", "Una paraula que no tothom coneix", "A word not everyone knows"),
    body: [
      T("Todos reciben la misma palabra secreta en su móvil, menos el impostor. Mira lo que ve cada uno.", "Tothom rep la mateixa paraula secreta al mòbil, menys l'impostor. Mira què veu cadascú.", "Everyone gets the same secret word on their phone, except the impostor. See what each one sees."),
      T("La tripulación quiere descubrir al impostor. El impostor quiere pasar desapercibido o adivinar la palabra.", "La tripulació vol descobrir l'impostor. L'impostor vol passar desapercebut o endevinar la paraula.", "The crew wants to expose the impostor. The impostor wants to blend in, or guess the word.")
    ],
    scene: phoneScene
  },
  {
    tab: T("Pistas", "Pistes", "Clues"),
    title: T("Una pista cada uno y a votar", "Una pista cadascú i a votar", "One clue each, then vote"),
    body: [
      T("Di algo que demuestre que conoces la palabra, pero sin regalársela al impostor.", "Digues alguna cosa que demostri que coneixes la paraula, però sense regalar-la a l'impostor.", "Say something that proves you know the word, without handing it to the impostor."),
      T("Cuando habéis hablado todos, votáis en la app. Sale quien tenga más votos y se ve si era impostor. Si hay empate, se vota otra vez entre los empatados.", "Quan heu parlat tots, voteu a l'app. Surt qui tingui més vots i es veu si era impostor. Si hi ha empat, es torna a votar entre els empatats.", "Once everyone has spoken, you vote in the app. Most votes is out, and their role is shown. If there is a tie, you vote again between those tied.")
    ],
    scene: clueScene
  },
  {
    tab: T("Adivinar", "Endevinar", "Guessing"),
    title: T("La jugada a todo o nada", "La jugada a tot o res", "All or nothing"),
    body: [T("El impostor puede pulsar «Intentar adivinar» en cualquier momento de la ronda. Si acierta, gana; si falla, está fuera.", "L'impostor pot prémer «Intentar endevinar» en qualsevol moment de la ronda. Si l'encerta, guanya; si falla, és fora.", "The impostor can press the guess button at any point in the round. Right means victory; wrong means they are out.")],
    scene: guessScene
  },
  {
    tab: T("Final", "Final", "The end"),
    title: T("¿Quién gana y cuántos impostores poner?", "Qui guanya i quants impostors posar?", "Who wins, and how many impostors?"),
    body: [
      T("La tripulación gana cuando no queda ningún impostor. Los impostores ganan cuando son tantos como los tripulantes.", "La tripulació guanya quan no queda cap impostor. Els impostors guanyen quan són tants com els tripulants.", "The crew wins when no impostors are left. Impostors win when they match the crew in number."),
      T("Con pocos jugadores, un impostor es suficiente.", "Amb pocs jugadors, un impostor és suficient.", "With few players, one impostor is plenty.")
    ],
    scene: (ctx) => lookup(ctx, {
      label: T("¿Cuántos sois?", "Quants sou?", "How many players?"), min: 3, max: 16, value: 6,
      rows: (count) => [
        [T("Impostores recomendados", "Impostors recomanats", "Suggested impostors"), String(Math.max(1, Math.floor(count / 4)))],
        [T("Máximo permitido", "Màxim permès", "Maximum allowed"), String(maxImpostors(count))],
        [T("Fallos que aguanta la tripulación con un impostor", "Errors que aguanta la tripulació amb un impostor", "Wrong votes the crew can survive with one impostor"), String(Math.max(0, count - 3))]
      ]
    })
  },
  {
    tab: T("Estrategia", "Estratègia", "Strategy"),
    title: T("Cómo jugar cada papel", "Com jugar cada paper", "How to play each role"),
    body: [T("El equilibrio está en la pista: ni muy clara ni muy vaga.", "L'equilibri és a la pista: ni massa clara ni massa vaga.", "It is all about the clue: not too clear, not too vague.")],
    scene: (ctx) => tabs(ctx, [
      { icon: "🧑‍🚀", label: CREW, points: [
        T("Evita lo obvio: «mar» para PLAYA se lo pone en bandeja.", "Evita el que és obvi: «mar» per a PLATJA li ho posa en safata.", "Avoid the obvious: “sea” for BEACH gives it away."),
        T("Desconfía de las pistas que valen para todo.", "Desconfia de les pistes que valen per a tot.", "Be wary of clues that could fit anything.")
      ] },
      { icon: "🎭", label: IMPOSTOR, points: [
        T("Escucha bien y di algo cercano a lo que ya se ha dicho.", "Escolta bé i digues alguna cosa propera al que ja s'ha dit.", "Listen closely and say something near what has been said."),
        T("Si te toca empezar, usa una palabra amplia y dila con seguridad.", "Si et toca començar, fes servir una paraula àmplia i digues-la amb seguretat.", "If you have to start, use a broad word and say it with confidence."),
        T("Cuando te vayan a echar, intenta adivinar: no tienes nada que perder.", "Quan et vagin a fer fora, intenta endevinar: no hi tens res a perdre.", "If you are about to be voted out, guess: you have nothing to lose.")
      ] }
    ])
  }
];

export const quiz = [
  { q: T("Quedan 1 impostor y 1 tripulante. ¿Qué pasa?", "Queden 1 impostor i 1 tripulant. Què passa?", "1 impostor and 1 crew member remain. What happens?"),
    options: [T("Se vota otra vez", "Es torna a votar", "You vote again"), T("Ganan los impostores", "Guanyen els impostors", "The impostors win"), T("Gana la tripulación", "Guanya la tripulació", "The crew wins")], answer: 1,
    why: T("Ya son tantos como los tripulantes.", "Ja són tants com els tripulants.", "They already match the crew in number.") },
  { q: T("El impostor escribe una palabra equivocada. ¿Qué le pasa?", "L'impostor escriu una paraula equivocada. Què li passa?", "The impostor types the wrong word. What happens to them?"),
    options: [T("Nada, sigue jugando", "Res, continua jugant", "Nothing, they play on"), T("Queda eliminado", "Queda eliminat", "They are eliminated")], answer: 1,
    why: T("Por eso conviene estar muy seguro.", "Per això convé estar-ne molt segur.", "That is why you should be very sure.") },
  { q: T("La votación empata entre dos personas. ¿Qué hacéis?", "La votació empata entre dues persones. Què feu?", "The vote ties between two people. What do you do?"),
    options: [T("Votar otra vez entre esas dos", "Tornar a votar entre aquestes dues", "Vote again between those two"), T("Pasar de ronda sin expulsar", "Passar de ronda sense expulsar", "Skip to the next round")], answer: 0,
    why: T("En el desempate solo se puede votar a los empatados.", "En el desempat només es pot votar els empatats.", "In the tiebreak you can only vote for those tied.") }
];
