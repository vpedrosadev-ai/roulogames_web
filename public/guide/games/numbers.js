import { T, button, h, people, person, resetButton, row, scene, tabs } from "../guide-kit.js";

const YOU = T("Tú", "Tu", "You");
const VIEW = {
  hint: T("Mira el móvil de cada uno: {name} ve todos los números menos el suyo.", "Mira el mòbil de cadascú: {name} veu tots els números menys el seu.", "Look at each phone: {name} sees every number except their own.")
};

function viewScene(ctx) {
  const cast = [["🙂", ctx.t(YOU), 27], ["🦊", "Ana", 64], ["🐻", "Leo", 8], ["🐸", "Mar", 91]];
  return scene({ who: 0 }, (state, set) => ({
    nodes: [
      h("div", { class: "guide-tabs" }, cast.map(([emoji, name], index) => button(`📱 ${name}`, () => set({ who: index }), { key: `phone-${index}`, kind: "tab", pressed: index === state.who }))),
      people(cast.map(([emoji, name, value], index) => person({ emoji, name, note: index === state.who ? "?" : String(value), tone: index === state.who ? "accent" : "" })))
    ],
    say: ctx.t(VIEW.hint, { name: cast[state.who][1] })
  }));
}

const ASK = {
  start: T("Tu número está entre estos 100. Haz una pregunta de sí o no.", "El teu número és entre aquests 100. Fes una pregunta de sí o no.", "Your number is one of these 100. Ask a yes or no question."),
  yes: T("Sí. Quedan {left} números posibles.", "Sí. Queden {left} números possibles.", "Yes. {left} numbers are still possible."),
  no: T("No. Quedan {left} números posibles.", "No. Queden {left} números possibles.", "No. {left} numbers are still possible."),
  win: T("¡Era el {secret}! Lo has sacado con {count} preguntas.", "Era el {secret}! L'has tret amb {count} preguntes.", "It was {secret}! You got it with {count} questions."),
  miss: T("No es el {guess}. Sigue preguntando.", "No és el {guess}. Continua preguntant.", "It is not {guess}. Keep asking."),
  tap: T("Cuando lo tengas claro, toca tu número.", "Quan ho tinguis clar, toca el teu número.", "When you are sure, tap your number.")
};
const digits = (value) => String(value).split("").map(Number);
const QUESTIONS = [
  { text: T("¿Es mayor que 50?", "És més gran que 50?", "Is it above 50?"), test: (value) => value > 50 },
  { text: T("¿Es par?", "És parell?", "Is it even?"), test: (value) => value % 2 === 0 },
  { text: T("¿Es múltiplo de 3?", "És múltiple de 3?", "Is it a multiple of 3?"), test: (value) => value % 3 === 0 },
  { text: T("¿Acaba en 5 o más?", "Acaba en 5 o més?", "Does it end in 5 or more?"), test: (value) => value % 10 >= 5 },
  { text: T("¿Sus cifras suman más de 9?", "Les xifres sumen més de 9?", "Do its digits add up to more than 9?"), test: (value) => digits(value).reduce((a, b) => a + b, 0) > 9 },
  { text: T("¿Está entre 26 y 75?", "És entre 26 i 75?", "Is it between 26 and 75?"), test: (value) => value > 25 && value <= 75 }
];

function askScene(ctx) {
  const deal = () => ({ secret: 1 + Math.floor(Math.random() * 100), asked: [], answer: null, misses: [], guess: 0 });
  return scene(deal, (state, set, reset) => {
    const possible = (value) => !state.misses.includes(value) && state.asked.every((index) => QUESTIONS[index].test(value) === QUESTIONS[index].test(state.secret));
    const won = state.guess === state.secret;
    const left = Array.from({ length: 100 }, (_, index) => index + 1).filter(possible).length;
    const guess = (value) => set(value === state.secret ? { guess: value } : { guess: value, misses: [...state.misses, value] });
    return {
      nodes: [
        h("div", { class: "guide-hundred" }, Array.from({ length: 100 }, (_, index) => index + 1).map((value) => h("button", {
          type: "button", key: `n${value}`, class: won && value === state.secret ? "is-found" : "", disabled: won || !possible(value), onclick: () => guess(value)
        }, String(value)))),
        h("div", { class: "guide-tabs" }, won ? null : QUESTIONS.map((question, index) => button(ctx.t(question.text), () => set({ asked: [...state.asked, index], answer: question.test(state.secret), guess: 0 }), { key: `q${index}`, disabled: state.asked.includes(index) })), resetButton(ctx, reset))
      ],
      say: won ? ctx.t(ASK.win, { secret: state.secret, count: state.asked.length }) : state.guess ? ctx.t(ASK.miss, { guess: state.guess })
        : state.answer === null ? ctx.t(ASK.start) : `${ctx.t(state.answer ? ASK.yes : ASK.no, { left })} ${left < 12 ? ctx.t(ASK.tap) : ""}`,
      tone: won ? "good" : state.guess ? "bad" : "info"
    };
  });
}

export const steps = [
  {
    tab: T("La idea", "La idea", "The idea"),
    title: T("El secreto lo tienes tú… y no lo sabes", "El secret el tens tu… i no ho saps", "The secret is yours… and you do not know it"),
    body: [
      T("La app reparte un valor a cada uno. Todos ven los de los demás, pero en tu pantalla el tuyo sale oculto.", "L'app reparteix un valor a cadascú. Tothom veu els dels altres, però a la teva pantalla el teu surt amagat.", "The app gives everyone a value. You see everyone else's, but on your screen yours is hidden."),
      T("Tu objetivo es descubrir cuál te ha tocado preguntando a los demás.", "El teu objectiu és descobrir quin t'ha tocat preguntant als altres.", "Your goal is to find out what you got by asking the others.")
    ],
    scene: viewScene
  },
  {
    tab: T("Preguntar", "Preguntar", "Asking"),
    title: T("Descarta números con cada pregunta", "Descarta números amb cada pregunta", "Rule out numbers with every question"),
    body: [T("Las preguntas se hacen en voz alta y se responden con sí o no. Practica aquí: las buenas preguntas eliminan la mitad de las opciones.", "Les preguntes es fan en veu alta i es responen amb sí o no. Practica aquí: les bones preguntes eliminen la meitat de les opcions.", "Questions are asked out loud and answered yes or no. Practise here: good questions remove half of the options.")],
    tip: T("no repitas lo que ya se deduce. Si es mayor que 50, preguntar si es mayor que 30 no aporta nada.", "no repeteixis el que ja es dedueix. Si és més gran que 50, preguntar si és més gran que 30 no aporta res.", "do not ask what you can already work out. If it is above 50, asking if it is above 30 tells you nothing."),
    scene: askScene
  },
  {
    tab: T("Modos", "Modes", "Modes"),
    title: T("Tres formas de jugar", "Tres maneres de jugar", "Three ways to play"),
    body: [T("El anfitrión elige la modalidad y reparte. Cambiarla empieza una ronda nueva.", "L'amfitrió tria la modalitat i reparteix. Canviar-la comença una ronda nova.", "The host picks the mode and deals. Changing it starts a new round.")],
    scene: (ctx) => tabs(ctx, [
      { icon: "🔢", label: T("Números", "Números", "Numbers"), points: [
        T("Del 1 al 100, sin repetir en la misma ronda.", "De l'1 al 100, sense repetir a la mateixa ronda.", "From 1 to 100, with no repeats in a round."),
        T("Como no se repiten, los números que ves en los demás no son el tuyo.", "Com que no es repeteixen, els números que veus en els altres no són el teu.", "Since there are no repeats, any number you can see is not yours.")
      ] },
      { icon: "🌟", label: T("Famosos", "Famosos", "Famous people"), points: [
        T("«¿Estoy vivo?», «¿Soy deportista?», «¿Canto?»", "«Estic viu?», «Soc esportista?», «Canto?»", "“Am I alive?”, “Am I an athlete?”, “Do I sing?”"),
        T("Empieza por lo general y ve cerrando.", "Comença pel que és general i ves tancant.", "Start broad and narrow it down.")
      ] },
      { icon: "🧹", label: T("Objetos", "Objectes", "Objects"), points: [
        T("«¿Estoy en la cocina?», «¿Quepo en una mano?»", "«Soc a la cuina?», «Cabo en una mà?»", "“Am I in the kitchen?”, “Do I fit in one hand?”"),
        T("Cada uno lo lee en su idioma.", "Cadascú ho llegeix en el seu idioma.", "Everyone reads it in their own language.")
      ] }
    ])
  },
  {
    tab: T("En la mesa", "A la taula", "At the table"),
    title: T("Las normas las ponéis vosotros", "Les normes les poseu vosaltres", "You set the house rules"),
    body: [T("La app solo reparte y guarda el secreto: no lleva turnos ni comprueba aciertos. Acordad antes cómo jugáis.", "L'app només reparteix i guarda el secret: no porta torns ni comprova encerts. Acordeu abans com jugueu.", "The app only deals and keeps the secret: it does not track turns or check answers. Agree on how you will play.")],
    scene: (ctx) => tabs(ctx, [
      { icon: "🔄", label: T("Por turnos", "Per torns", "Taking turns"), points: [
        T("Una pregunta cada uno, en círculo. Si la respuesta es sí, podéis dejar repetir.", "Una pregunta cadascú, en cercle. Si la resposta és sí, podeu deixar repetir.", "One question each, going round. If the answer is yes, you can allow another."),
        T("Gana quien antes diga su valor.", "Guanya qui abans digui el seu valor.", "First to name their value wins.")
      ] },
      { icon: "⏱", label: T("Exprés", "Exprés", "Speed round"), points: [
        T("Un minuto por persona para preguntar sin parar.", "Un minut per persona per preguntar sense parar.", "One minute each to ask non-stop."),
        T("Si fallas al decir tu valor, pierdes el turno.", "Si falles en dir el teu valor, perds el torn.", "If you name the wrong value, you lose your turn.")
      ] }
    ])
  }
];

export const quiz = [
  { q: T("En tu pantalla ves el 64, el 8 y el 91. ¿Puede ser 64 tu número?", "A la teva pantalla veus el 64, el 8 i el 91. Pot ser 64 el teu número?", "On your screen you see 64, 8 and 91. Can 64 be your number?"),
    options: [T("Sí", "Sí", "Yes"), T("No", "No", "No")], answer: 1,
    why: T("Dentro de una ronda no se repiten valores.", "Dins d'una ronda no es repeteixen valors.", "Values never repeat within a round.") },
  { q: T("¿Dónde dices tu respuesta?", "On dius la teva resposta?", "Where do you give your answer?"),
    options: [T("La escribo en la app", "L'escric a l'app", "I type it in the app"), T("En voz alta, al grupo", "En veu alta, al grup", "Out loud, to the group")], answer: 1,
    why: T("Los demás ven tu valor, así que ellos te dicen si aciertas.", "Els altres veuen el teu valor, així que ells et diuen si l'encertes.", "The others can see your value, so they tell you if you are right.") }
];
