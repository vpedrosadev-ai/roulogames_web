import { T, button, h, resetButton, row, scene, tabs } from "../guide-kit.js";

// Iguales que CLIP_STEPS y SCORE_STEPS en app.js (lo comprueba el test).
export const CLIPS = { normal: [0.5, 1, 2, 4, 8, 16], pro: [0.2, 0.4, 0.8, 1.5, 3, 5] };
export const POINTS = [100, 80, 60, 40, 20, 10];

const CLIP = {
  listen: T("Oyes {seconds} s. Si aciertas ahora, te llevas {points} puntos.", "Sents {seconds} s. Si l'encertes ara, t'emportes {points} punts.", "You hear {seconds} s. Get it right now and you score {points} points."),
  win: T("🎉 ¡Acertaste con {seconds} s! +{points} puntos.", "🎉 L'has encertat amb {seconds} s! +{points} punts.", "🎉 Got it in {seconds} s! +{points} points."),
  lose: T("Seis intentos gastados: 0 puntos y se revela la canción.", "Sis intents gastats: 0 punts i es revela la cançó.", "All six tries used: 0 points and the song is revealed."),
  guess: T("✔ Acertar", "✔ Encertar", "✔ Right guess"),
  wrong: T("✘ Fallar", "✘ Fallar", "✘ Wrong guess"),
  skip: T("⏭ Saltar", "⏭ Saltar", "⏭ Skip"),
  points: T("{points} pts", "{points} pts", "{points} pts")
};

function clipScene(ctx) {
  const seconds = (value) => value.toLocaleString(ctx.language);
  return scene({ mode: "normal", step: 0, end: "" }, (state, set, reset) => {
    const clips = CLIPS[state.mode];
    const fail = () => (state.step === clips.length - 1 ? set({ end: "lose" }) : set({ step: state.step + 1 }));
    return {
      nodes: [
        row(button("🟢 Normal", () => set({ mode: "normal", step: 0, end: "" }), { key: "normal", kind: "tab", pressed: state.mode === "normal" }), button("🔥 Pro", () => set({ mode: "pro", step: 0, end: "" }), { key: "pro", kind: "tab", pressed: state.mode === "pro" })),
        h("ol", { class: "guide-clips" }, clips.map((clip, index) => h("li", { class: index < state.step || state.end === "lose" ? "is-past" : index === state.step ? "is-now" : "" },
          h("span", { text: `${seconds(clip)} s` }), h("i", { style: { "--size": `${8 + 92 * (clip / clips.at(-1))}%` } }), h("strong", { text: ctx.t(CLIP.points, { points: POINTS[index] }) })))),
        row(...(state.end ? [resetButton(ctx, reset)] : [
          button(ctx.t(CLIP.guess), () => set({ end: "win" }), { key: "guess", kind: "primary" }), button(ctx.t(CLIP.wrong), fail, { key: "wrong" }), button(ctx.t(CLIP.skip), fail, { key: "skip" })]))
      ],
      say: ctx.t(CLIP[state.end || "listen"], { seconds: seconds(clips[state.step]), points: POINTS[state.step] }),
      tone: state.end === "win" ? "good" : state.end ? "bad" : "info"
    };
  });
}

export const steps = [
  {
    tab: T("Cómo va", "Com va", "How it works"),
    title: T("Cuanto antes la reconozcas, más puntos", "Com abans la reconeguis, més punts", "The sooner you recognise it, the more you score"),
    body: [
      T("Suena un trocito de canción. Escribe el título o salta: cada fallo o salto te deja oír un poco más, pero vale menos.", "Sona un trosset de cançó. Escriu el títol o salta: cada error o salt et deixa sentir una mica més, però val menys.", "A tiny clip plays. Type the title or skip: each miss or skip lets you hear a bit more, but it is worth less."),
      T("Tienes seis intentos por canción. Prueba a acertar y a fallar.", "Tens sis intents per cançó. Prova d'encertar i de fallar.", "You get six tries per song. Try guessing right and wrong.")
    ],
    tip: T("fallar cuesta lo mismo que saltar. Si tienes una sospecha, escríbela.", "fallar costa el mateix que saltar. Si tens una sospita, escriu-la.", "a wrong guess costs the same as a skip. If you have a hunch, type it."),
    scene: clipScene
  },
  {
    tab: T("Opciones", "Opcions", "Options"),
    title: T("Configura el reto", "Configura el repte", "Set up your challenge"),
    body: [T("Antes de jugar eliges estas cuatro cosas y una categoría de canciones.", "Abans de jugar tries aquestes quatre coses i una categoria de cançons.", "Before playing you choose these four things and a song category.")],
    scene: (ctx) => tabs(ctx, [
      { icon: "🎧", label: T("Reto", "Repte", "Challenge"), points: [
        T("10 canciones: partida completa, hasta 1000 puntos.", "10 cançons: partida completa, fins a 1000 punts.", "10 songs: a full game, up to 1000 points."),
        T("Diario: una sola canción al día por categoría. Solo en individual.", "Diari: una sola cançó al dia per categoria. Només en individual.", "Daily: a single song a day per category. Solo only.")
      ] },
      { icon: "🎲", label: T("Inicio", "Inici", "Clip start"), points: [
        T("Intro: el trozo empieza en el segundo cero.", "Intro: el tros comença al segon zero.", "Intro: the clip starts at second zero."),
        T("Momento aleatorio: puede sonar cualquier parte. Más difícil.", "Moment aleatori: pot sonar qualsevol part. Més difícil.", "Random moment: any part may play. Harder.")
      ] },
      { icon: "🔥", label: T("Dificultad", "Dificultat", "Difficulty"), points: [
        T("Normal: de 0,5 a 16 segundos.", "Normal: de 0,5 a 16 segons.", "Normal: from 0.5 to 16 seconds."),
        T("Pro: de 0,2 a 5 segundos.", "Pro: de 0,2 a 5 segons.", "Pro: from 0.2 to 5 seconds.")
      ] },
      { icon: "👥", label: T("Jugadores", "Jugadors", "Players"), points: [
        T("Individual: guarda tu puntuación en la clasificación.", "Individual: desa la teva puntuació a la classificació.", "Solo: save your score to the leaderboard."),
        T("Multijugador: crea una sala, comparte el enlace y mirad los puntos de todos en directo.", "Multijugador: crea una sala, comparteix l'enllaç i mireu els punts de tothom en directe.", "Multiplayer: create a room, share the link and follow everyone's points live.")
      ] }
    ])
  }
];

export const quiz = [
  { q: T("Saltas dos veces y aciertas a la tercera. ¿Cuántos puntos?", "Saltes dues vegades i l'encertes a la tercera. Quants punts?", "You skip twice and get it on the third try. How many points?"),
    options: [T("100", "100", "100"), T("60", "60", "60"), T("40", "40", "40")], answer: 1,
    why: T("100, 80 y 60: el tercer intento vale 60.", "100, 80 i 60: el tercer intent val 60.", "100, 80, 60: the third try is worth 60.") },
  { q: T("¿Escribir un título equivocado resta puntos?", "Escriure un títol equivocat resta punts?", "Does typing a wrong title take points away?"),
    options: [T("Sí", "Sí", "Yes"), T("No, pero gastas un intento", "No, però gastes un intent", "No, but it uses up a try")], answer: 1,
    why: T("Es lo mismo que saltar: oirás un trozo más largo.", "És el mateix que saltar: sentiràs un tros més llarg.", "It is the same as skipping: you will hear a longer clip.") }
];
