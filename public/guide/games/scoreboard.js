import { T, button, h, resetButton, row, scene, tabs } from "../guide-kit.js";

const TABLE = {
  player: T("Jugador", "Jugador", "Player"),
  total: T("Total", "Total", "Total"),
  round: T("R{n}", "R{n}", "R{n}"),
  cell: T("{name}, ronda {n}", "{name}, ronda {n}", "{name}, round {n}"),
  high: T("Mayor puntuación primero", "Puntuació més alta primer", "Highest score first"),
  low: T("Menor puntuación primero", "Puntuació més baixa primer", "Lowest score first"),
  say: T("Va ganando {name} con {total}. Cambia un número o el orden.", "Va guanyant {name} amb {total}. Canvia un número o l'ordre.", "{name} is winning with {total}. Change a number or the order."),
  tie: T("Empate en cabeza con {total}.", "Empat al capdavant amb {total}.", "Tied for the lead with {total}.")
};

function tableScene(ctx) {
  const initial = () => ({ low: false, scores: { Ana: [12, 5, 8], Leo: [7, 15, 9], Mar: [10, 4, 6] } });
  return scene(initial, (state, set, reset) => {
    const total = (name) => state.scores[name].reduce((a, b) => a + b, 0);
    const names = Object.keys(state.scores).sort((a, b) => (state.low ? total(a) - total(b) : total(b) - total(a)));
    const change = (name, index) => (event) => {
      const value = Number(event.target.value) || 0;
      // Tras el cambio de foco: así el tabulador llega a la casilla siguiente.
      setTimeout(() => set((now) => ({ scores: { ...now.scores, [name]: now.scores[name].map((old, place) => (place === index ? value : old)) } })));
    };
    return {
      nodes: [
        h("table", { class: "guide-table" },
          h("thead", {}, h("tr", {}, h("th", { scope: "col", text: ctx.t(TABLE.player) }), [1, 2, 3].map((n) => h("th", { scope: "col", text: ctx.t(TABLE.round, { n }) })), h("th", { scope: "col", text: ctx.t(TABLE.total) }))),
          h("tbody", {}, names.map((name, place) => h("tr", {}, h("th", { scope: "row", text: `${place === 0 ? "👑 " : ""}${name}` }),
            state.scores[name].map((score, index) => h("td", {}, h("input", { type: "number", inputmode: "numeric", value: score, key: `${name}-${index}`, "aria-label": ctx.t(TABLE.cell, { name, n: index + 1 }), onchange: change(name, index) }))),
            h("td", {}, h("strong", { text: String(total(name)) })))))),
        row(button(ctx.t(TABLE.high), () => set({ low: false }), { key: "high", kind: "tab", pressed: !state.low }), button(ctx.t(TABLE.low), () => set({ low: true }), { key: "low", kind: "tab", pressed: state.low }), resetButton(ctx, reset))
      ],
      say: ctx.t(total(names[0]) === total(names[1]) ? TABLE.tie : TABLE.say, { name: names[0], total: total(names[0]) })
    };
  });
}

export const steps = [
  {
    tab: T("La tabla", "La taula", "The table"),
    title: T("El papel y boli, en todos los móviles", "El paper i boli, a tots els mòbils", "Pen and paper, on every phone"),
    body: [
      T("No es un juego: es el marcador para cualquier otro, de cartas, de mesa o de lo que sea. Apuntas los puntos por rondas y todos lo ven a la vez.", "No és un joc: és el marcador per a qualsevol altre, de cartes, de taula o del que sigui. Apuntes els punts per rondes i tothom ho veu alhora.", "This is not a game: it is the scoreboard for any other, be it cards, board games or anything else. You enter points by round and everyone sees them at once."),
      T("Edita los números y cambia quién gana: el que más tiene o el que menos.", "Edita els números i canvia qui guanya: qui més en té o qui menys.", "Edit the numbers and switch who wins: most points or fewest.")
    ],
    scene: tableScene
  },
  {
    tab: T("Crear sala", "Crear sala", "Create a room"),
    title: T("Opciones al crear la sala", "Opcions en crear la sala", "Room options"),
    body: [T("Quien crea la sala la administra: añade jugadores, edita puntos y finaliza la partida.", "Qui crea la sala l'administra: afegeix jugadors, edita punts i finalitza la partida.", "Whoever creates the room manages it: adding players, editing points and finishing the game.")],
    scene: (ctx) => tabs(ctx, [
      { icon: "🔁", label: T("Rondas", "Rondes", "Rounds"), points: [
        T("De 1 a 80. Si os quedáis cortos, se pueden añadir sobre la marcha.", "D'1 a 80. Si us quedeu curts, se'n poden afegir sobre la marxa.", "From 1 to 80. If you run short, you can add more as you go."),
        T("Quien entra tarde tiene un 0 en las rondas ya jugadas.", "Qui entra tard té un 0 a les rondes ja jugades.", "Latecomers get a 0 for rounds already played.")
      ] },
      { icon: "✏️", label: T("Quién edita", "Qui edita", "Who edits"), points: [
        T("Por defecto, solo el administrador.", "Per defecte, només l'administrador.", "By default, only the host."),
        T("Puedes permitir que cada jugador edite su propia fila.", "Pots permetre que cada jugador editi la seva fila.", "You can let each player edit their own row.")
      ] },
      { icon: "🔒", label: T("Contraseña", "Contrasenya", "Password"), points: [
        T("Es opcional y solo afecta a quien entra como jugador.", "És opcional i només afecta qui entra com a jugador.", "Optional, and only for those joining as players."),
        T("Los espectadores siempre pueden mirar sin contraseña.", "Els espectadors sempre poden mirar sense contrasenya.", "Spectators can always watch without one.")
      ] },
      { icon: "🏴‍☠️", label: T("Traidores a Bordo", "Traïdors a Bord", "Traitors Aboard"), points: [
        T("Un modo especial: en cada ronda apuntas además el rol de cada uno y qué bando ganó.", "Un mode especial: a cada ronda apuntes també el rol de cadascú i quin bàndol va guanyar.", "A special mode: each round you also record everyone's role and which side won.")
      ] }
    ])
  }
];

export const quiz = [
  { q: T("Jugáis al golf, donde gana quien menos tiene. ¿Qué orden eliges?", "Jugueu a golf, on guanya qui menys en té. Quin ordre tries?", "You are playing golf, where the lowest score wins. Which order do you pick?"),
    options: [TABLE.high, TABLE.low], answer: 1,
    why: T("Así la primera posición es para quien menos puntos tenga.", "Així la primera posició és per a qui menys punts tingui.", "That puts whoever has the fewest points first.") },
  { q: T("Un amigo solo quiere mirar y la sala tiene contraseña. ¿La necesita?", "Un amic només vol mirar i la sala té contrasenya. La necessita?", "A friend only wants to watch and the room has a password. Do they need it?"),
    options: [T("Sí", "Sí", "Yes"), T("No", "No", "No")], answer: 1,
    why: T("Entrar como espectador es siempre libre.", "Entrar com a espectador és sempre lliure.", "Joining as a spectator is always open.") }
];
