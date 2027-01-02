import { T, button, flipCards, h, lookup, people, person, resetButton, row, scene, tabs, voting } from "../guide-kit.js";

const SVG = "http://www.w3.org/2000/svg";
// Los mismos dibujos que usa el juego (public/images/wolf-icons.svg).
function icon(name) {
  const svg = document.createElementNS(SVG, "svg");
  const use = document.createElementNS(SVG, "use");
  use.setAttribute("href", `/images/wolf-icons.svg#${name}`);
  svg.append(use);
  return svg;
}

const WOLF = T("Lobo", "Llop", "Wolf");
const VILLAGER = T("Aldeano", "Vilatà", "Villager");
const SEER = T("Vidente", "Vident", "Seer");
const DOCTOR = T("Doctor", "Doctor", "Doctor");
const WITCH = T("Bruja", "Bruixa", "Witch");

// Igual que recommendedWolfRoles() en wolf-engine.js (lo comprueba el test).
export function recommendedRoles(count) {
  return { werewolf: Math.max(1, Math.floor(count / 4)), seer: true, doctor: true, witch: count >= 7, hunter: count >= 7, wolfCub: count >= 12, elder: count >= 10, idiot: count >= 13 };
}

const BALANCE = {
  hint: T("Quedan {wolves} lobos y {village} aldeanos. Toca a alguien para eliminarlo.", "Queden {wolves} llops i {village} vilatans. Toca algú per eliminar-lo.", "{wolves} wolves and {village} villagers left. Tap someone to eliminate them."),
  village: T("🌞 No queda ningún lobo: gana la aldea.", "🌞 No queda cap llop: guanya el poble.", "🌞 No wolves left: the village wins."),
  wolves: T("🌕 Hay tantos lobos como aldeanos: ganan los lobos.", "🌕 Hi ha tants llops com vilatans: guanyen els llops.", "🌕 There are as many wolves as villagers: the wolves win.")
};

function balanceScene(ctx) {
  const cast = [["🐺", "Leo", true], ["🦊", "Ana"], ["🐸", "Mar"], ["🐺", "Noa", true], ["🦉", "Pau"], ["🐝", "Iris"], ["🐯", "Teo"]];
  return scene({ out: [] }, (state, set, reset) => {
    const alive = cast.filter(([, name]) => !state.out.includes(name));
    const wolves = alive.filter(([, , wolf]) => wolf).length;
    const village = alive.length - wolves;
    const end = !wolves ? "village" : wolves >= village ? "wolves" : "";
    return {
      nodes: [
        people(cast.map(([emoji, name, wolf]) => person({ emoji, name, note: ctx.t(wolf ? WOLF : VILLAGER), tone: wolf ? "red" : "", out: state.out.includes(name), disabled: Boolean(end) || state.out.includes(name), onclick: () => set({ out: [...state.out, name] }) }))),
        row(resetButton(ctx, reset))
      ],
      say: ctx.t(BALANCE[end || "hint"], { wolves, village }),
      tone: end === "village" ? "good" : end ? "bad" : "info"
    };
  });
}

const NIGHT = {
  wolves: T("🐺 Despiertan los lobos. ¿A quién atacan?", "🐺 Es desperten els llops. Qui ataquen?", "🐺 The wolves wake up. Who do they attack?"),
  seer: T("🔮 Despierta la Vidente. ¿A quién investiga?", "🔮 Es desperta la Vident. Qui investiga?", "🔮 The Seer wakes up. Who do they check?"),
  doctor: T("{result} 🩺 Ahora el Doctor. ¿A quién protege?", "{result} 🩺 Ara el Doctor. Qui protegeix?", "{result} 🩺 Now the Doctor. Who do they protect?"),
  witch: T("🧪 La Bruja sabe que han atacado a {victim}. ¿Gasta una pócima?", "🧪 La Bruixa sap que han atacat {victim}. Gasta una poció?", "🧪 The Witch knows {victim} was attacked. Do they use a potion?"),
  isWolf: T("{name} es del equipo de los lobos.", "{name} és de l'equip dels llops.", "{name} is on the wolves' team."),
  notWolf: T("{name} no es de los lobos.", "{name} no és dels llops.", "{name} is not a wolf."),
  heal: T("💚 Salvar a {victim}", "💚 Salvar {victim}", "💚 Save {victim}"),
  poison: T("☠️ Envenenar a Leo", "☠️ Enverinar en Leo", "☠️ Poison Leo"),
  skip: T("No usar nada", "No fer servir res", "Use nothing"),
  peace: T("🌅 Amanece y no ha muerto nadie.", "🌅 Es fa de dia i no ha mort ningú.", "🌅 Dawn breaks and nobody has died."),
  deaths: T("🌅 Amanece. Esta noche ha caído: {names}.", "🌅 Es fa de dia. Aquesta nit ha caigut: {names}.", "🌅 Dawn breaks. Fallen last night: {names}.")
};

function nightScene(ctx) {
  const cast = [
    { emoji: "🐺", name: "Leo", role: WOLF, wolf: true }, { emoji: "🔮", name: "Ana", role: SEER }, { emoji: "🩺", name: "Mar", role: DOCTOR },
    { emoji: "🧪", name: "Pau", role: WITCH }, { emoji: "🧑‍🌾", name: "Noa", role: VILLAGER }, { emoji: "🧑‍🌾", name: "Teo", role: VILLAGER }
  ];
  const order = ["wolves", "seer", "doctor", "witch", "dawn"];
  const actor = { wolves: "Leo", seer: "Ana", doctor: "Mar", witch: "Pau" };
  return scene({ phase: 0, victim: "", seen: "", saved: "", potion: "" }, (state, set, reset) => {
    const phase = order[state.phase];
    const choose = (name) => set({ phase: state.phase + 1, ...(phase === "wolves" ? { victim: name } : phase === "seer" ? { seen: name } : { saved: name }) });
    const allowed = (item) => (phase === "wolves" ? !item.wolf : phase === "seer" ? item.name !== "Ana" : phase === "doctor");
    const dead = new Set();
    if (phase === "dawn") {
      if (state.saved !== state.victim && state.potion !== "heal") dead.add(state.victim);
      if (state.potion === "poison") dead.add("Leo");
    }
    const seenWolf = cast.find((item) => item.name === state.seen)?.wolf;
    const say = phase === "dawn" ? (dead.size ? ctx.t(NIGHT.deaths, { names: [...dead].join(", ") }) : ctx.t(NIGHT.peace))
      : ctx.t(NIGHT[phase], { victim: state.victim, result: state.seen ? ctx.t(seenWolf ? NIGHT.isWolf : NIGHT.notWolf, { name: state.seen }) : "" });
    const potion = (kind) => () => set({ potion: kind, phase: 4 });
    return {
      nodes: [
        people(cast.map((item) => person({ ...item, note: ctx.t(item.role), tone: actor[phase] === item.name ? "accent" : item.wolf ? "red" : "", out: dead.has(item.name), disabled: !allowed(item), onclick: phase === "witch" || phase === "dawn" ? undefined : () => choose(item.name) }))),
        row(
          phase === "witch" ? [button(ctx.t(NIGHT.heal, { victim: state.victim }), potion("heal"), { key: "heal" }), button(ctx.t(NIGHT.poison), potion("poison"), { key: "poison" }), button(ctx.t(NIGHT.skip), potion(""), { key: "skip", kind: "quiet" })] : null,
          phase !== "witch" ? resetButton(ctx, reset) : null)
      ],
      say,
      tone: phase !== "dawn" ? "info" : dead.size ? "bad" : "good"
    };
  });
}

const DAY = {
  out: T("{name} sale de la aldea con {count} votos y se revela su rol.", "{name} surt del poble amb {count} vots i es revela el seu rol.", "{name} is banished with {count} votes and their role is revealed."),
  tie: T("Empate. En la partida se vuelve a votar, pero solo entre los empatados.", "Empat. A la partida es torna a votar, però només entre els empatats.", "It's a tie. In the game you vote again, but only between those tied.")
};

function dayScene(ctx) {
  const voters = [["🦊", "Ana"], ["🐻", "Leo"], ["🐸", "Mar"], ["🦉", "Pau"]].map(([emoji, name]) => ({ emoji, name }));
  return voting(ctx, {
    voters,
    decide: (tally, cast) => {
      if (cast < voters.length) return null;
      const high = Math.max(...Object.values(tally));
      const top = Object.keys(tally).filter((name) => tally[name] === high);
      return top.length > 1 ? { done: true, say: ctx.t(DAY.tie) } : { done: true, winner: top[0], badge: "🚪", tone: "bad", say: ctx.t(DAY.out, { name: top[0], count: high }) };
    }
  });
}

const YES = T("Sí", "Sí", "Yes");

export const steps = [
  {
    tab: T("Objetivo", "Objectiu", "Goal"),
    title: T("La aldea contra los lobos", "El poble contra els llops", "The village against the wolves"),
    body: [
      T("Hay lobos escondidos entre vosotros. Se conocen entre ellos; el resto de la aldea no sabe quiénes son.", "Hi ha llops amagats entre vosaltres. Es coneixen entre ells; la resta del poble no sap qui són.", "Wolves are hiding among you. They know each other; the rest of the village has no idea who they are."),
      T("La aldea gana si elimina a todos los lobos. Los lobos ganan cuando son tantos como el resto. Elimina a gente y busca los dos finales.", "El poble guanya si elimina tots els llops. Els llops guanyen quan són tants com la resta. Elimina gent i busca els dos finals.", "The village wins by eliminating every wolf. The wolves win when they match everyone else in number. Eliminate people and find both endings.")
    ],
    tip: T("si aún vive el Cazador, o la Bruja con su veneno, la partida puede seguir un poco más: todavía pueden matar a un lobo.", "si encara viu el Caçador, o la Bruixa amb el seu verí, la partida pot continuar una mica més: encara poden matar un llop.", "if the Hunter, or a Witch with poison left, is still alive, the game may go on a little longer: they can still kill a wolf."),
    scene: balanceScene
  },
  {
    tab: T("Roles", "Rols", "Roles"),
    title: T("¿Quién es quién?", "Qui és qui?", "Who is who?"),
    body: [T("Cada uno recibe un rol secreto en su móvil. Los especiales aparecen según cuántos seáis y lo que active el anfitrión.", "Cadascú rep un rol secret al mòbil. Els especials apareixen segons quants sigueu i el que activi l'amfitrió.", "Everyone gets a secret role on their phone. Special roles depend on how many you are and what the host turns on.")],
    scene: (ctx) => flipCards(ctx, [
      { icon: () => icon("werewolf"), title: WOLF, tone: "red", text: T("Cada noche la manada elige una víctima. De día, disimula.", "Cada nit la bandada tria una víctima. De dia, dissimula.", "The pack picks a victim every night. By day, act innocent.") },
      { icon: () => icon("wolf-cub"), title: T("Cachorro", "Cadell", "Wolf Cub"), tone: "red", text: T("Cuenta como lobo. Si muere, la noche siguiente la manada ataca a dos.", "Compta com a llop. Si mor, la nit següent la bandada n'ataca dos.", "Counts as a wolf. If it dies, the pack attacks two people the next night.") },
      { icon: () => icon("villager"), title: VILLAGER, text: T("Sin poderes. Escucha, sospecha y vota bien.", "Sense poders. Escolta, sospita i vota bé.", "No powers. Listen, suspect and vote well.") },
      { icon: () => icon("seer"), title: SEER, tone: "blue", text: T("Cada noche descubre si alguien es del equipo de los lobos.", "Cada nit descobreix si algú és de l'equip dels llops.", "Each night, learns whether someone is on the wolves' team.") },
      { icon: () => icon("doctor"), title: DOCTOR, tone: "blue", text: T("Cada noche protege a alguien, pero no a la misma persona dos noches seguidas.", "Cada nit protegeix algú, però no la mateixa persona dues nits seguides.", "Protects someone each night, but never the same person twice in a row.") },
      { icon: () => icon("witch"), title: WITCH, tone: "blue", text: T("Una pócima salva a la víctima de esa noche y otra mata a quien quiera. Una de cada por partida.", "Una poció salva la víctima d'aquella nit i una altra mata qui vulgui. Una de cada per partida.", "One potion saves that night's victim, another kills anyone. One of each per game.") },
      { icon: () => icon("hunter"), title: T("Cazador", "Caçador", "Hunter"), tone: "blue", text: T("Si muere, dispara a otra persona antes de irse.", "Si mor, dispara a una altra persona abans d'anar-se'n.", "When killed, shoots someone else before leaving.") },
      { icon: () => icon("elder"), title: T("Anciano", "Ancià", "Elder"), tone: "blue", text: T("Sobrevive al primer ataque de los lobos.", "Sobreviu al primer atac dels llops.", "Survives the wolves' first attack.") },
      { icon: () => icon("idiot"), title: T("Tonto del pueblo", "Babau del poble", "Village Idiot"), tone: "blue", text: T("Si la aldea lo expulsa, se salva, pero ya no vota más.", "Si el poble l'expulsa, se salva, però ja no vota més.", "If the village votes them out they survive, but can never vote again.") }
    ])
  },
  {
    tab: T("Noche", "Nit", "Night"),
    title: T("Vive una noche entera", "Viu una nit sencera", "Play through a whole night"),
    body: [
      T("Todos cerráis los ojos y el móvil narra. Cada rol se despierta por turno, actúa en secreto y vuelve a dormir.", "Tots tanqueu els ulls i el mòbil narra. Cada rol es desperta per torn, actua en secret i torna a dormir.", "Everyone closes their eyes and the phone narrates. Each role wakes in turn, acts in secret and goes back to sleep."),
      T("Aquí decides por todos, en el mismo orden que la partida: lobos, Vidente, Doctor y Bruja.", "Aquí decideixes per tothom, en el mateix ordre que la partida: llops, Vident, Doctor i Bruixa.", "Here you decide for everyone, in the same order as the game: wolves, Seer, Doctor and Witch.")
    ],
    scene: nightScene
  },
  {
    tab: T("Día", "Dia", "Day"),
    title: T("Debate y votación", "Debat i votació", "Debate and vote"),
    body: [
      T("Al amanecer se anuncia quién ha caído. Hablad, acusad y defendeos; después cada vivo vota a otra persona.", "En fer-se de dia s'anuncia qui ha caigut. Parleu, acuseu i defenseu-vos; després cada viu vota una altra persona.", "At dawn the fallen are announced. Talk, accuse and defend yourselves; then everyone alive votes for someone else."),
      T("Sale quien tenga más votos. Los eliminados miran en silencio.", "Surt qui tingui més vots. Els eliminats miren en silenci.", "Whoever has the most votes is out. Eliminated players watch in silence.")
    ],
    scene: dayScene
  },
  {
    tab: T("Partida", "Partida", "Setup"),
    title: T("Roles recomendados", "Rols recomanats", "Recommended roles"),
    body: [T("El anfitrión puede cambiarlos, pero este reparto está equilibrado. El narrador es la app: jugáis todos.", "L'amfitrió els pot canviar, però aquest repartiment està equilibrat. El narrador és l'app: jugueu tots.", "The host can change them, but this mix is balanced. The app is the narrator, so everyone gets to play.")],
    scene: (ctx) => lookup(ctx, {
      label: T("¿Cuántos sois?", "Quants sou?", "How many players?"), min: 5, max: 20, value: 8,
      rows: (count) => {
        const roles = recommendedRoles(count);
        const extra = ["witch", "hunter", "elder", "wolfCub", "idiot"];
        const specials = 2 + extra.filter((role) => roles[role]).length;
        const from = (role, minimum) => (roles[role] ? YES : T(`Desde ${minimum}`, `Des de ${minimum}`, `From ${minimum}`));
        return [
          [T("Lobos", "Llops", "Wolves"), String(roles.werewolf)],
          [T("Vidente y Doctor", "Vident i Doctor", "Seer and Doctor"), YES],
          [T("Bruja y Cazador", "Bruixa i Caçador", "Witch and Hunter"), from("witch", 7)],
          [T("Anciano", "Ancià", "Elder"), from("elder", 10)],
          [T("Cachorro", "Cadell", "Wolf Cub"), from("wolfCub", 12)],
          [T("Tonto del pueblo", "Babau del poble", "Village Idiot"), from("idiot", 13)],
          [T("Aldeanos", "Vilatans", "Villagers"), String(count - roles.werewolf - specials)]
        ];
      }
    })
  },
  {
    tab: T("Estrategia", "Estratègia", "Strategy"),
    title: T("Trucos para sobrevivir", "Trucs per sobreviure", "Survival tricks"),
    body: [T("Elige tu bando.", "Tria el teu bàndol.", "Pick your side.")],
    scene: (ctx) => tabs(ctx, [
      { icon: "🏡", label: T("Aldea", "Poble", "Village"), points: [
        T("Fíjate en quién vota a quién: los lobos suelen protegerse.", "Fixa't en qui vota a qui: els llops se solen protegir.", "Watch who votes for whom: wolves tend to protect each other."),
        T("Vidente: no te descubras el primer día o serás la próxima víctima.", "Vident: no et descobreixis el primer dia o seràs la propera víctima.", "Seer: do not reveal yourself on day one, or you will be next."),
        T("Bruja: la pócima de vida suele valer más al principio.", "Bruixa: la poció de vida sol valer més al principi.", "Witch: the healing potion is usually worth more early on.")
      ] },
      { icon: "🐺", label: T("Lobos", "Llops", "Wolves"), points: [
        T("Poneos de acuerdo con la mirada: si empatáis, hay que volver a elegir.", "Poseu-vos d'acord amb la mirada: si empateu, cal tornar a triar.", "Agree with a look: if you tie, you have to choose again."),
        T("Acusa de vez en cuando a otro lobo: da mucha credibilidad.", "Acusa de tant en tant un altre llop: dona molta credibilitat.", "Accuse a fellow wolf now and then: it buys a lot of trust."),
        T("Ataca a quien razona bien, no a quien hace ruido.", "Ataca qui raona bé, no qui fa soroll.", "Attack the sharp thinkers, not the loud ones.")
      ] }
    ])
  }
];

export const quiz = [
  { q: T("El Doctor protegió a Ana anoche. ¿Puede repetir hoy?", "El Doctor va protegir l'Ana ahir a la nit. Pot repetir avui?", "The Doctor protected Ana last night. Can they do it again tonight?"),
    options: [T("Sí", "Sí", "Yes"), T("No, tiene que cambiar", "No, ha de canviar", "No, they must switch")], answer: 1,
    why: T("Nunca a la misma persona dos noches seguidas.", "Mai la mateixa persona dues nits seguides.", "Never the same person two nights in a row.") },
  { q: T("La votación del día acaba en empate. ¿Qué pasa?", "La votació del dia acaba en empat. Què passa?", "The day vote ends in a tie. What happens?"),
    options: [T("No sale nadie", "No surt ningú", "Nobody leaves"), T("Salen todos los empatados", "Surten tots els empatats", "All tied players leave"), T("Se vota otra vez entre ellos", "Es torna a votar entre ells", "You vote again between them")], answer: 2,
    why: T("Solo se puede votar a quienes empataron.", "Només es pot votar qui ha empatat.", "You can only vote for those who tied.") },
  { q: T("La aldea expulsa al Cazador. ¿Y ahora?", "El poble expulsa el Caçador. I ara?", "The village banishes the Hunter. What now?"),
    options: [T("Dispara a alguien antes de irse", "Dispara a algú abans d'anar-se'n", "They shoot someone before leaving"), T("Solo dispara si lo matan los lobos", "Només dispara si el maten els llops", "They only shoot if wolves kill them")], answer: 0,
    why: T("Da igual cómo muera: siempre tiene su último disparo.", "Tant és com mori: sempre té el seu últim tret.", "It does not matter how they die: they always get a last shot.") }
];
