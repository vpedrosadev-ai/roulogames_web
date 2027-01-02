import { T, button, flipCards, lookup, people, person, resetButton, row, scene, steps as stepList, tabs, voting, h } from "../guide-kit.js";

const PRESIDENT = T("Presidente", "President", "President");
const BOMB = T("Bomba", "Bomba", "Bomb");
const BLUE = T("Azul", "Blau", "Blue");
const RED = T("Rojo", "Vermell", "Red");
const ROOM_A = T("Sala A", "Sala A", "Room A");
const ROOM_B = T("Sala B", "Sala B", "Room B");
const LEADER = T("Líder", "Líder", "Leader");
const YOU = T("Tú", "Tu", "You");

// Rehenes por ronda y reparto, iguales que countdown-engine.js (lo comprueba el test).
export function hostagesFor(count) {
  if (count <= 10) return [1, 1, 1];
  if (count <= 15) return [2, 1, 1];
  return [3, 2, 1];
}

function roomsBoard(ctx, rooms) {
  return h("div", { class: "guide-rooms" }, rooms.map(([title, nodes]) => h("section", { class: "guide-room" }, h("h4", { text: ctx.t(title) }), people(nodes))));
}

const GOAL = {
  red: T("💥 La Bomba y el Presidente están juntos: gana el Rojo.", "💥 La Bomba i el President són junts: guanya el Vermell.", "💥 The Bomb and the President are together: Red wins."),
  blue: T("🛡️ Están en salas distintas: gana el Azul.", "🛡️ Són en sales diferents: guanya el Blau.", "🛡️ They are in different rooms: Blue wins.")
};

function goalScene(ctx) {
  const cast = [
    { id: "president", emoji: "🎩", name: PRESIDENT, tone: "blue" },
    { id: "blue", emoji: "🔵", name: BLUE, tone: "blue" },
    { id: "bomb", emoji: "💣", name: BOMB, tone: "red" },
    { id: "red", emoji: "🔴", name: RED, tone: "red" }
  ];
  return scene({ president: "A", blue: "A", bomb: "B", red: "B" }, (state, set) => {
    const together = state.president === state.bomb;
    const inRoom = (id) => cast.filter((item) => state[item.id] === id).map((item) => person({
      ...item, name: ctx.t(item.name), key: item.id, onclick: () => set({ [item.id]: id === "A" ? "B" : "A" })
    }));
    return { nodes: roomsBoard(ctx, [[ROOM_A, inRoom("A")], [ROOM_B, inRoom("B")]]), say: ctx.t(together ? GOAL.red : GOAL.blue), tone: together ? "bad" : "good" };
  });
}

const VOTE = {
  done: T("{name} tiene 3 de 5 votos, más de la mitad de la sala: ¡nuevo líder al instante!", "{name} té 3 de 5 vots, més de la meitat de la sala: nou líder a l'instant!", "{name} has 3 of 5 votes, more than half the room: new leader right away!"),
  none: T("Nadie ha llegado a 3 votos: Leo sigue siendo el líder.", "Ningú ha arribat a 3 vots: en Leo continua sent el líder.", "Nobody reached 3 votes: Leo stays as leader.")
};

function voteScene(ctx) {
  const voters = [["🦊", "Ana"], ["🐻", "Leo"], ["🐸", "Mar"], ["🦉", "Pau"], ["🐙", "Noa"]].map(([emoji, name]) => ({ emoji, name, canSelfVote: true }));
  return voting(ctx, {
    voters,
    badge: { name: "Leo", text: `⭐ ${ctx.t(LEADER)}` },
    decide: (tally, cast) => {
      const winner = Object.keys(tally).find((name) => tally[name] * 2 > voters.length);
      if (winner && winner !== "Leo") return { done: true, winner, badge: `⭐ ${ctx.t(LEADER)}`, tone: "good", say: ctx.t(VOTE.done, { name: winner }) };
      return cast === voters.length ? { done: true, say: ctx.t(VOTE.none) } : null;
    }
  });
}

const SHARE = {
  pick: T("Elige con quién hablar y qué quieres ver.", "Tria amb qui parlar i què vols veure.", "Choose who to talk to and what you want to see."),
  color: T("Pedir color", "Demanar color", "Ask for colour"),
  card: T("Pedir carta", "Demanar carta", "Ask for card"),
  accepted: T("{name} acepta. Tú ves «{theirs}» y {name} ve «{yours}». Siempre es mutuo y la app no miente.", "{name} accepta. Tu veus «{theirs}» i {name} veu «{yours}». Sempre és mutu i l'app no menteix.", "{name} accepts. You see “{theirs}” and {name} sees “{yours}”. It is always mutual, and the app never lies."),
  rejected: T("{name} rechaza. No ves nada… pero negarse también es una pista.", "{name} ho rebutja. No veus res… però negar-s'hi també és una pista.", "{name} says no. You see nothing… but refusing is a clue too."),
  youCard: T("Tu carta: Rojo", "La teva carta: Vermell", "Your card: Red")
};

function shareScene(ctx) {
  const cast = [
    { emoji: "🦊", name: "Ana", team: BLUE, role: PRESIDENT, accepts: "color" },
    { emoji: "🐸", name: "Mar", team: RED, role: BOMB, accepts: "both" },
    { emoji: "🦉", name: "Pau", team: BLUE, role: BLUE, accepts: "both" }
  ];
  return scene({ who: 1, kind: "" }, (state, set) => {
    const target = cast[state.who];
    const ok = state.kind && (target.accepts === "both" || target.accepts === state.kind);
    const seen = state.kind === "card" ? target.role : target.team;
    return {
      nodes: [
        people(person({ emoji: "🙂", name: ctx.t(YOU), note: ctx.t(SHARE.youCard), tone: "red" }), cast.map((item, index) => person({
          ...item, selected: index === state.who, note: index === state.who && ok ? ctx.t(seen) : "?",
          tone: index === state.who && ok ? (item.team === RED ? "red" : "blue") : "", onclick: () => set({ who: index, kind: "" })
        }))),
        row(button(ctx.t(SHARE.color), () => set({ kind: "color" }), { key: "color", pressed: state.kind === "color" }), button(ctx.t(SHARE.card), () => set({ kind: "card" }), { key: "card", pressed: state.kind === "card" }))
      ],
      say: !state.kind ? ctx.t(SHARE.pick) : ctx.t(ok ? SHARE.accepted : SHARE.rejected, { name: target.name, theirs: ctx.t(seen), yours: ctx.t(RED) }),
      tone: !state.kind ? "info" : ok ? "good" : "bad"
    };
  });
}

const HOSTAGE = {
  hint: T("Eres el líder de la Sala A. Marca a quién envías y deja que acabe el tiempo.", "Ets el líder de la Sala A. Marca qui envies i deixa que s'acabi el temps.", "You lead Room A. Mark who you send, then let time run out."),
  picked: T("Enviarás a {name}. La otra sala no sabe a quién recibirá.", "Enviaràs {name}. L'altra sala no sap qui rebrà.", "You will send {name}. The other room does not know who is coming."),
  end: T("⏱ Se acaba el tiempo", "⏱ S'acaba el temps", "⏱ Time runs out"),
  swapped: T("{name} pasa a la Sala B e Iris viene a la tuya. Ahora toca cambiar de habitación de verdad.", "{name} passa a la Sala B i la Iris ve a la teva. Ara toca canviar d'habitació de debò.", "{name} goes to Room B and Iris comes to yours. Now everyone really walks to their new room."),
  random: T("No elegiste a nadie, así que la app envió a {name} al azar. Iris viene a tu sala.", "No has triat ningú, així que l'app ha enviat {name} a l'atzar. La Iris ve a la teva sala.", "You picked nobody, so the app sent {name} at random. Iris comes to your room."),
  tag: T("Rehén", "Ostatge", "Hostage")
};

function hostageScene(ctx) {
  const mine = [["🦊", "Ana"], ["🐸", "Mar"], ["🦉", "Pau"]];
  return scene({ picked: "", moved: "" }, (state, set, reset) => {
    const chip = ([emoji, name], clickable) => person({
      emoji, name, selected: clickable ? state.picked === name : undefined, note: name === state.picked || name === state.moved || (state.moved && name === "Iris") ? ctx.t(HOSTAGE.tag) : "",
      tone: name === state.moved || (state.moved && name === "Iris") ? "accent" : "", onclick: clickable ? () => set({ picked: state.picked === name ? "" : name }) : undefined
    });
    const iris = ["🐝", "Iris"];
    const roomA = [person({ emoji: "🙂", name: ctx.t(YOU), badge: `⭐ ${ctx.t(LEADER)}` }), ...mine.filter(([, name]) => name !== state.moved).map((item) => chip(item, !state.moved)), ...(state.moved ? [chip(iris)] : [])];
    const roomB = [person({ emoji: "🐯", name: "Teo", badge: `⭐ ${ctx.t(LEADER)}` }), ...(state.moved ? [chip(mine.find(([, name]) => name === state.moved))] : [chip(iris)]), person({ emoji: "🐙", name: "Noa" })];
    return {
      nodes: [
        roomsBoard(ctx, [[ROOM_A, roomA], [ROOM_B, roomB]]),
        row(state.moved ? resetButton(ctx, reset) : button(ctx.t(HOSTAGE.end), () => set({ moved: state.picked || mine[Math.floor(Math.random() * mine.length)][1] }), { key: "end", kind: "primary" }))
      ],
      say: state.moved ? ctx.t(state.picked ? HOSTAGE.swapped : HOSTAGE.random, { name: state.moved }) : state.picked ? ctx.t(HOSTAGE.picked, { name: state.picked }) : ctx.t(HOSTAGE.hint),
      tone: state.moved ? "good" : "info"
    };
  });
}

export const steps = [
  {
    tab: T("Objetivo", "Objectiu", "Goal"),
    title: T("Todo depende de quién acaba con quién", "Tot depèn de qui acaba amb qui", "It all comes down to who ends up with whom"),
    body: [
      T("Sois dos equipos secretos, Azul y Rojo, repartidos en dos habitaciones de verdad. Nadie sabe de qué equipo son los demás.", "Sou dos equips secrets, Blau i Vermell, repartits en dues habitacions de debò. Ningú sap de quin equip són els altres.", "You are two secret teams, Blue and Red, split across two real rooms. Nobody knows which team the others are on."),
      T("Tras tres rondas solo se mira una cosa: si la Bomba y el Presidente están en la misma sala. Toca a la gente para moverla y mira quién ganaría.", "Després de tres rondes només es mira una cosa: si la Bomba i el President són a la mateixa sala. Toca la gent per moure-la i mira qui guanyaria.", "After three rounds only one thing matters: whether the Bomb and the President share a room. Tap people to move them and see who would win.")
    ],
    scene: goalScene
  },
  {
    tab: T("Cartas", "Cartes", "Cards"),
    title: T("Tu carta secreta", "La teva carta secreta", "Your secret card"),
    body: [
      T("Al empezar, cada uno mira su carta en su móvil sin que nadie la vea.", "En començar, cadascú mira la seva carta al mòbil sense que ningú la vegi.", "At the start, everyone checks their card on their own phone, in secret."),
      T("Azules y Rojos son siempre los mismos. Si sois impares, sobra uno: el Apostador.", "Blaus i Vermells són sempre els mateixos. Si sou senars, en sobra un: l'Apostador.", "Blue and Red always have equal numbers. With an odd count there is one extra: the Gambler.")
    ],
    scene: (ctx) => flipCards(ctx, [
      { icon: "🎩", title: PRESIDENT, tone: "blue", text: T("Equipo Azul. Al final no puedes estar en la sala de la Bomba.", "Equip Blau. Al final no pots ser a la sala de la Bomba.", "Blue team. At the end you must not be in the Bomb's room.") },
      { icon: "💣", title: BOMB, tone: "red", text: T("Equipo Rojo. Tienes que acabar en la sala del Presidente.", "Equip Vermell. Has d'acabar a la sala del President.", "Red team. You must end up in the President's room.") },
      { icon: "🔵", title: BLUE, tone: "blue", text: T("Descubre quién es la Bomba y aléjala del Presidente.", "Descobreix qui és la Bomba i allunya-la del President.", "Find out who the Bomb is and keep it away from the President.") },
      { icon: "🔴", title: RED, tone: "red", text: T("Encuentra al Presidente y lleva la Bomba hasta él.", "Troba el President i porta-li la Bomba.", "Find the President and get the Bomb to them.") },
      { icon: "🎲", title: T("Apostador", "Apostador", "Gambler"), text: T("Vas por libre. Antes de revelar las cartas apuestas qué equipo gana: si aciertas, ganas tú también.", "Vas per lliure. Abans de revelar les cartes apostes quin equip guanya: si l'encertes, també guanyes.", "You play alone. Before the reveal you bet on the winning team: guess right and you win too.") }
    ])
  },
  {
    tab: T("Rondas", "Rondes", "Rounds"),
    title: T("Tres rondas contrarreloj", "Tres rondes contrarellotge", "Three rounds against the clock"),
    body: [
      T("La app os divide en dos salas al azar y nombra un líder en cada una. Id cada uno a la vuestra: no se habla entre salas.", "L'app us divideix en dues sales a l'atzar i nomena un líder a cadascuna. Aneu cadascú a la vostra: no es parla entre sales.", "The app splits you into two rooms at random and names a leader in each. Go to your room: no talking between rooms."),
      T("En ritmo normal las rondas duran 3, 2 y 1 minuto. Al acabar cada una se intercambian rehenes. Mueve el número para ver vuestra partida.", "En ritme normal les rondes duren 3, 2 i 1 minut. En acabar cadascuna s'intercanvien ostatges. Mou el número per veure la vostra partida.", "At normal pace the rounds last 3, 2 and 1 minutes. Hostages are swapped after each one. Move the number to see your game.")
    ],
    scene: (ctx) => lookup(ctx, {
      label: T("¿Cuántos sois?", "Quants sou?", "How many players?"), min: 6, max: 20, value: 8,
      rows: (count) => [
        [T("Azules", "Blaus", "Blue"), String(Math.floor(count / 2))],
        [T("Rojos", "Vermells", "Red"), String(Math.floor(count / 2))],
        [T("Apostador", "Apostador", "Gambler"), count % 2 ? T("Sí", "Sí", "Yes") : T("No", "No", "No")],
        [T("Sala A / Sala B", "Sala A / Sala B", "Room A / Room B"), `${Math.ceil(count / 2)} / ${Math.floor(count / 2)}`],
        [T("Rehenes por sala en cada ronda", "Ostatges per sala a cada ronda", "Hostages per room each round"), stepList(hostagesFor(count))]
      ]
    })
  },
  {
    tab: T("Líder", "Líder", "Leader"),
    title: T("El líder manda… mientras lo queráis", "El líder mana… mentre el vulgueu", "The leader rules… while you let them"),
    body: [
      T("Solo el líder decide quién sale como rehén, así que interesa que sea de los tuyos.", "Només el líder decideix qui surt com a ostatge, així que interessa que sigui dels teus.", "Only the leader decides who leaves as a hostage, so you want one from your team."),
      T("Puedes cambiar tu voto cuando quieras. En cuanto alguien reúne más de la mitad de los votos de su sala, pasa a ser líder.", "Pots canviar el vot quan vulguis. Quan algú reuneix més de la meitat dels vots de la sala, passa a ser líder.", "You can change your vote at any time. As soon as someone has more than half of their room's votes, they take over.")
    ],
    scene: voteScene
  },
  {
    tab: T("Compartir", "Compartir", "Sharing"),
    title: T("Habla, miente y enseña", "Parla, menteix i ensenya", "Talk, lie and show"),
    body: [
      T("De palabra puedes decir lo que quieras, también mentir. Para demostrar algo usa la app: pide ver el color o la carta entera de alguien de tu sala.", "De paraula pots dir el que vulguis, també mentir. Per demostrar alguna cosa fes servir l'app: demana veure el color o la carta sencera d'algú de la teva sala.", "Out loud you can say anything, lies included. To prove something, use the app: ask to see the colour or the full card of someone in your room."),
      T("La otra persona puede negarse. Si acepta, los dos os veis lo mismo.", "L'altra persona s'hi pot negar. Si accepta, tots dos us veieu el mateix.", "They can refuse. If they accept, you both see the same thing from each other.")
    ],
    tip: T("el color descarta mucho y arriesga poco. Guarda la carta entera para quien ya sea de confianza.", "el color descarta molt i arrisca poc. Guarda la carta sencera per a qui ja sigui de confiança.", "a colour rules out a lot at little risk. Save your full card for people you already trust."),
    scene: shareScene
  },
  {
    tab: T("Rehenes", "Ostatges", "Hostages"),
    title: T("El intercambio", "L'intercanvi", "The swap"),
    body: [
      T("Antes de que acabe el tiempo, cada líder marca a los rehenes de su sala. No puede enviarse a sí mismo.", "Abans que s'acabi el temps, cada líder marca els ostatges de la seva sala. No es pot enviar a si mateix.", "Before time runs out, each leader marks the hostages from their room. Leaders cannot send themselves."),
      T("Las dos salas intercambian a la vez y el mismo número de personas.", "Les dues sales intercanvien alhora i el mateix nombre de persones.", "Both rooms swap at the same time, and the same number of people.")
    ],
    scene: hostageScene
  },
  {
    tab: T("Estrategia", "Estratègia", "Strategy"),
    title: T("Qué hacer con cada carta", "Què fer amb cada carta", "What to do with each card"),
    body: [T("Elige un papel y mira por dónde empezar.", "Tria un paper i mira per on començar.", "Pick a role to see where to start.")],
    scene: (ctx) => tabs(ctx, [
      { icon: "🎩", label: PRESIDENT, points: [
        T("No lo grites: si los Rojos te localizan, moverán la Bomba hacia ti.", "No ho cridis: si els Vermells et localitzen, mouran la Bomba cap a tu.", "Do not shout it: if Red finds you, they will move the Bomb towards you."),
        T("Comparte color primero y busca a un Azul que pueda hacerse pasar por ti.", "Comparteix color primer i busca un Blau que es pugui fer passar per tu.", "Share colour first and find a Blue who can pretend to be you."),
        T("Si eres líder no te pueden enviar, pero la Bomba sí puede venir.", "Si ets líder no et poden enviar, però la Bomba sí que pot venir.", "As leader you cannot be sent away, but the Bomb can still come to you.")
      ] },
      { icon: "💣", label: BOMB, points: [
        T("Encuentra a un Rojo de confianza: necesitas que te muevan en el momento justo.", "Troba un Vermell de confiança: necessites que et moguin en el moment just.", "Find a Red you trust: you need to be moved at the right moment."),
        T("Averigua en qué sala está el Presidente antes de la última ronda.", "Esbrina a quina sala és el President abans de l'última ronda.", "Find out which room the President is in before the last round."),
        T("En la última ronda solo cuenta dónde acabas, no dónde has estado.", "A l'última ronda només compta on acabes, no on has estat.", "In the last round only where you end up counts, not where you have been.")
      ] },
      { icon: "🔵", label: BLUE, points: [
        T("Haz de señuelo: di que tú eres el Presidente.", "Fes d'esquer: digues que tu ets el President.", "Be a decoy: claim to be the President."),
        T("Consigue un líder Azul para controlar los rehenes.", "Aconsegueix un líder Blau per controlar els ostatges.", "Get a Blue leader so you control the hostages.")
      ] },
      { icon: "🔴", label: RED, points: [
        T("Haz que los Azules persigan a una Bomba falsa: tú.", "Fes que els Blaus persegueixin una Bomba falsa: tu.", "Make Blue chase a fake Bomb: you."),
        T("Ofrécete como rehén para llevar información a la otra sala.", "Ofereix-te d'ostatge per portar informació a l'altra sala.", "Volunteer as a hostage to carry information to the other room.")
      ] }
    ])
  }
];

export const quiz = [
  { q: T("Acaba la última ronda. El Presidente está en la Sala B y la Bomba, en la Sala A. ¿Quién gana?", "S'acaba l'última ronda. El President és a la Sala B i la Bomba, a la Sala A. Qui guanya?", "The last round ends. The President is in Room B and the Bomb is in Room A. Who wins?"),
    options: [T("El Azul", "El Blau", "Blue"), T("El Rojo", "El Vermell", "Red"), T("Empate", "Empat", "It's a tie")], answer: 0,
    why: T("Están separados, que es justo lo que quería el Azul.", "Estan separats, que és just el que volia el Blau.", "They are apart, which is exactly what Blue wanted.") },
  { q: T("El tiempo se acaba y el líder no ha elegido rehenes. ¿Qué pasa?", "El temps s'acaba i el líder no ha triat ostatges. Què passa?", "Time runs out and the leader has not picked hostages. What happens?"),
    options: [T("No hay intercambio", "No hi ha intercanvi", "There is no swap"), T("La app los elige al azar", "L'app els tria a l'atzar", "The app picks them at random"), T("Sale el líder", "Surt el líder", "The leader goes")], answer: 1,
    why: T("Nadie puede bloquear la partida por no elegir.", "Ningú pot bloquejar la partida per no triar.", "Nobody can stall the game by not choosing.") },
  { q: T("En una sala de 6 personas, ¿cuántos votos hacen falta para cambiar de líder?", "En una sala de 6 persones, quants vots calen per canviar de líder?", "In a room of 6, how many votes does it take to change the leader?"),
    options: [T("3", "3", "3"), T("4", "4", "4"), T("6", "6", "6")], answer: 1,
    why: T("Tiene que ser más de la mitad: con 3 de 6 no basta.", "Ha de ser més de la meitat: amb 3 de 6 no n'hi ha prou.", "It has to be more than half: 3 of 6 is not enough.") }
];
