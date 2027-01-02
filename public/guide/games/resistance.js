import { T, button, flipCards, h, lookup, people, person, resetButton, row, scene, steps as stepList, tabs } from "../guide-kit.js";

// Igual que RESISTANCE_RULES en server.js (lo comprueba el test).
export const RULES = {
  5: { spies: 2, teams: [2, 3, 2, 3, 3] }, 6: { spies: 2, teams: [2, 3, 4, 3, 4] }, 7: { spies: 3, teams: [2, 3, 3, 4, 4] },
  8: { spies: 3, teams: [3, 4, 4, 5, 5] }, 9: { spies: 3, teams: [3, 4, 4, 5, 5] }, 10: { spies: 4, teams: [3, 4, 4, 5, 5] }
};

const RESISTANCE = T("Resistencia", "Resistència", "Resistance");
const SPY = T("Espía", "Espia", "Spy");

const TRACK = {
  hint: T("Toca una misión: una vez, éxito; otra, sabotaje. Éxitos: {wins}. Sabotajes: {fails}.", "Toca una missió: un cop, èxit; un altre, sabotatge. Èxits: {wins}. Sabotatges: {fails}.", "Tap a mission: once for success, twice for sabotage. Successes: {wins}. Sabotaged: {fails}."),
  win: T("✊ Tres misiones con éxito: gana la Resistencia.", "✊ Tres missions amb èxit: guanya la Resistència.", "✊ Three successful missions: the Resistance wins."),
  lose: T("🕵️ Tres misiones saboteadas: ganan los espías.", "🕵️ Tres missions sabotejades: guanyen els espies.", "🕵️ Three sabotaged missions: the spies win.")
};

function trackScene(ctx) {
  return scene({ missions: ["", "", "", "", ""] }, (state, set, reset) => {
    const wins = state.missions.filter((item) => item === "win").length;
    const fails = state.missions.filter((item) => item === "fail").length;
    const end = wins >= 3 ? "win" : fails >= 3 ? "lose" : "";
    const turn = { "": "win", win: "fail", fail: "" };
    return {
      nodes: [
        h("div", { class: "guide-missions" }, state.missions.map((item, index) => h("button", {
          type: "button", class: `guide-mission ${item ? `is-${item}` : ""}`, key: `mission-${index}`, disabled: Boolean(end),
          onclick: () => set({ missions: state.missions.map((old, place) => (place === index ? turn[old] : old)) })
        }, h("small", { text: String(index + 1) }), item === "win" ? "✔" : item === "fail" ? "✘" : "·"))),
        row(resetButton(ctx, reset))
      ],
      say: ctx.t(TRACK[end || "hint"], { wins, fails }),
      tone: end === "win" ? "good" : end ? "bad" : "info"
    };
  });
}

const VOTE = {
  hint: T("Mar lidera y propone a Mar y Leo. Toca a cada uno para cambiar su voto y cuenta los votos.", "La Mar lidera i proposa la Mar i en Leo. Toca cadascú per canviar el seu vot i compta els vots.", "Mar leads and proposes Mar and Leo. Tap each person to change their vote, then count."),
  count: T("Contar votos", "Comptar vots", "Count votes"),
  again: T("Siguiente propuesta", "Proposta següent", "Next proposal"),
  yes: T("👍 A favor", "👍 A favor", "👍 Approve"),
  no: T("👎 En contra", "👎 En contra", "👎 Reject"),
  approved: T("{yes} a favor: más de la mitad. El equipo sale de misión.", "{yes} a favor: més de la meitat. L'equip surt de missió.", "{yes} in favour: more than half. The team goes on the mission."),
  rejected: T("Solo {yes} a favor: rechazado. Pasa a liderar la siguiente persona. Rechazos seguidos: {rejects} de 5.", "Només {yes} a favor: rebutjat. Passa a liderar la persona següent. Rebuigs seguits: {rejects} de 5.", "Only {yes} in favour: rejected. The next person leads. Rejections in a row: {rejects} of 5."),
  lost: T("Cinco rechazos seguidos en la misma misión: ganan los espías.", "Cinc rebuigs seguits a la mateixa missió: guanyen els espies.", "Five rejections in a row on the same mission: the spies win."),
  leader: T("Líder", "Líder", "Leader")
};

function voteScene(ctx) {
  const cast = [["🦊", "Ana"], ["🐻", "Leo"], ["🐸", "Mar"], ["🦉", "Pau"], ["🐙", "Noa"]];
  return scene({ votes: [true, true, true, false, false], counted: false, rejects: 0, leader: 2 }, (state, set, reset) => {
    const yes = state.votes.filter(Boolean).length;
    const approved = yes > cast.length / 2;
    const lost = state.rejects >= 5;
    return {
      nodes: [
        people(cast.map(([emoji, name], index) => person({
          emoji, name, badge: index === state.leader ? `⭐ ${ctx.t(VOTE.leader)}` : "", note: ctx.t(state.votes[index] ? VOTE.yes : VOTE.no), tone: state.votes[index] ? "blue" : "red",
          disabled: state.counted, onclick: () => set({ votes: state.votes.map((vote, place) => (place === index ? !vote : vote)) })
        }))),
        row(!state.counted ? button(ctx.t(VOTE.count), () => set({ counted: true, rejects: approved ? 0 : state.rejects + 1 }), { key: "count", kind: "primary" })
          : !approved && !lost ? button(ctx.t(VOTE.again), () => set({ counted: false, leader: (state.leader + 1) % cast.length }), { key: "count", kind: "primary" }) : null,
        resetButton(ctx, reset))
      ],
      say: ctx.t(lost ? VOTE.lost : !state.counted ? VOTE.hint : approved ? VOTE.approved : VOTE.rejected, { yes, rejects: state.rejects }),
      tone: !state.counted ? "info" : approved ? "good" : "bad"
    };
  });
}

const MISSION = {
  spy: T("El espía sabotea", "L'espia saboteja", "The spy sabotages"),
  second: T("El segundo espía también", "El segon espia també", "The second spy does too"),
  special: T("Es la misión 4 y sois 7 o más", "És la missió 4 i sou 7 o més", "It is mission 4 with 7+ players"),
  success: T("Misión superada con {count} sabotajes.", "Missió superada amb {count} sabotatges.", "Mission succeeds with {count} sabotages."),
  saved: T("Hay {count} sabotaje, pero esta misión necesita 2 para fracasar: ¡superada! Y ahora sabéis que había un espía.", "Hi ha {count} sabotatge, però aquesta missió en necessita 2 per fracassar: superada! I ara sabeu que hi havia un espia.", "There is {count} sabotage, but this mission needs 2 to fail: success! And now you know a spy was there."),
  failed: T("Misión fracasada con {count} sabotaje(s). Se ve cuántos hubo, nunca quién.", "Missió fracassada amb {count} sabotatge(s). Es veu quants n'hi ha hagut, mai qui.", "Mission fails with {count} sabotage(s). You see how many, never who.")
};

function missionScene(ctx) {
  return scene({ first: true, second: false, special: false }, (state, set) => {
    const count = Number(state.first) + Number(state.second);
    const failed = count >= (state.special ? 2 : 1);
    // Las cartas se enseñan ordenadas: así nadie deduce quién jugó cada una.
    const cards = Array.from({ length: 4 }, (_, index) => index >= 4 - count);
    return {
      nodes: [
        h("div", { class: "guide-hand" }, cards.map((bad) => h("span", { class: `guide-card ${bad ? "tone-hot" : "tone-ok"}` }, bad ? "💥" : "✔"))),
        h("div", { class: "guide-tabs" },
          button(ctx.t(MISSION.spy), () => set({ first: !state.first }), { key: "first", pressed: state.first }),
          button(ctx.t(MISSION.second), () => set({ second: !state.second }), { key: "second", pressed: state.second }),
          button(ctx.t(MISSION.special), () => set({ special: !state.special }), { key: "special", pressed: state.special }))
      ],
      say: ctx.t(failed ? MISSION.failed : count ? MISSION.saved : MISSION.success, { count }),
      tone: failed ? "bad" : "good"
    };
  });
}

export const steps = [
  {
    tab: T("Objetivo", "Objectiu", "Goal"),
    title: T("Cinco misiones, gana quien logre tres", "Cinc missions, guanya qui n'aconsegueixi tres", "Five missions, first to three wins"),
    body: [
      T("La Resistencia necesita completar tres misiones. Los espías, infiltrados entre vosotros, necesitan sabotear tres.", "La Resistència necessita completar tres missions. Els espies, infiltrats entre vosaltres, n'han de sabotejar tres.", "The Resistance needs to complete three missions. The spies hidden among you need to sabotage three."),
      T("Nadie queda eliminado: jugáis todos hasta el final.", "Ningú queda eliminat: jugueu tots fins al final.", "Nobody is eliminated: everyone plays to the end.")
    ],
    scene: trackScene
  },
  {
    tab: T("Bandos", "Bàndols", "Sides"),
    title: T("Mayoría despistada, minoría informada", "Majoria despistada, minoria informada", "A clueless majority, an informed minority"),
    body: [T("La clave es la información: los espías se conocen entre sí; los demás no saben nada.", "La clau és la informació: els espies es coneixen entre ells; els altres no saben res.", "It is all about information: spies know each other; the rest know nothing.")],
    scene: (ctx) => flipCards(ctx, [
      { icon: "✊", title: RESISTANCE, tone: "blue", text: T("Sois más, pero no sabéis en quién confiar. En misión siempre ayudáis: no podéis sabotear.", "Sou més, però no sabeu en qui confiar. En missió sempre ajudeu: no podeu sabotejar.", "You are more, but cannot tell who to trust. On missions you always help: you cannot sabotage.") },
      { icon: "🕵️", title: SPY, tone: "red", text: T("Ves quiénes son los otros espías. En misión eliges si ayudas, para disimular, o saboteas.", "Veus qui són els altres espies. En missió tries si ajudes, per dissimular, o saboteges.", "You see who the other spies are. On missions you choose to help, to stay hidden, or sabotage.") },
      { icon: "⭐", title: T("Líder", "Líder", "Leader"), text: T("Propone quién va a la misión. El cargo va rotando, así que le toca a todo el mundo.", "Proposa qui va a la missió. El càrrec va rotant, així que toca a tothom.", "Proposes who goes on the mission. It rotates, so everyone gets a go.") }
    ])
  },
  {
    tab: T("Votar", "Votar", "Voting"),
    title: T("Todos votáis el equipo", "Tots voteu l'equip", "Everyone votes on the team"),
    body: [
      T("El líder propone un equipo y todos votan a la vista. Necesita más de la mitad: con empate se rechaza.", "El líder proposa un equip i tothom vota a la vista. Necessita més de la meitat: amb empat es rebutja.", "The leader proposes a team and everyone votes openly. It needs more than half: a tie is a rejection."),
      T("Cuidado con rechazar sin parar: al quinto rechazo seguido ganan los espías.", "Compte amb rebutjar sense parar: al cinquè rebuig seguit guanyen els espies.", "Careful with endless rejections: the fifth in a row hands the spies the win.")
    ],
    scene: voteScene
  },
  {
    tab: T("Misión", "Missió", "Mission"),
    title: T("En secreto: ¿ayudas o saboteas?", "En secret: ajudes o saboteges?", "In secret: help or sabotage?"),
    body: [
      T("Solo actúan los del equipo elegido. Un único sabotaje basta para hundir la misión.", "Només actuen els de l'equip triat. Un únic sabotatge n'hi ha prou per enfonsar la missió.", "Only the chosen team acts. A single sabotage is enough to sink the mission."),
      T("Hay una excepción: con 7 o más jugadores, la misión 4 necesita dos sabotajes.", "Hi ha una excepció: amb 7 o més jugadors, la missió 4 necessita dos sabotatges.", "There is one exception: with 7 or more players, mission 4 needs two sabotages.")
    ],
    scene: missionScene
  },
  {
    tab: T("Partida", "Partida", "Setup"),
    title: T("Equipos según cuántos seáis", "Equips segons quants sigueu", "Team sizes for your group"),
    body: [T("El tamaño del equipo cambia en cada misión. Cuanto más grande, más fácil es que se cuele un espía.", "La mida de l'equip canvia a cada missió. Com més gran, més fàcil és que s'hi coli un espia.", "Team size changes with each mission. The bigger it is, the easier it is for a spy to slip in.")],
    scene: (ctx) => lookup(ctx, {
      label: T("¿Cuántos sois?", "Quants sou?", "How many players?"), min: 5, max: 10, value: 6,
      rows: (count) => [
        [RESISTANCE, String(count - RULES[count].spies)],
        [T("Espías", "Espies", "Spies"), String(RULES[count].spies)],
        [T("Equipo en cada misión", "Equip a cada missió", "Team for each mission"), stepList(RULES[count].teams)],
        [T("Sabotajes para hundir la misión 4", "Sabotatges per enfonsar la missió 4", "Sabotages to sink mission 4"), count >= 7 ? "2" : "1"]
      ]
    })
  },
  {
    tab: T("Estrategia", "Estratègia", "Strategy"),
    title: T("Cómo leer la mesa", "Com llegir la taula", "How to read the table"),
    body: [T("Cada voto deja rastro. Úsalo.", "Cada vot deixa rastre. Fes-lo servir.", "Every vote leaves a trail. Use it.")],
    scene: (ctx) => tabs(ctx, [
      { icon: "✊", label: RESISTANCE, points: [
        T("Recuerda quién iba en cada misión fallida: ahí hay un espía seguro.", "Recorda qui anava a cada missió fallida: allà hi ha un espia segur.", "Remember who was on each failed mission: there is definitely a spy there."),
        T("Pregunta por qué alguien votó a favor de un equipo en el que no estaba.", "Pregunta per què algú va votar a favor d'un equip on no era.", "Ask why someone approved a team they were not on."),
        T("Propón equipos parecidos a los que ya funcionaron.", "Proposa equips semblants als que ja van funcionar.", "Propose teams similar to the ones that worked.")
      ] },
      { icon: "🕵️", label: SPY, points: [
        T("No sabotees siempre a la primera: un éxito temprano te da confianza.", "No sabotegis sempre a la primera: un èxit d'hora et dona confiança.", "Do not always sabotage early: one success earns you trust."),
        T("Si vais dos espías al mismo equipo, el doble sabotaje os delata.", "Si aneu dos espies al mateix equip, el doble sabotatge us delata.", "If two spies are on the same team, a double sabotage gives you both away."),
        T("Siembra dudas entre quienes confían entre sí.", "Sembra dubtes entre els qui confien entre ells.", "Sow doubt between people who trust each other.")
      ] }
    ])
  }
];

export const quiz = [
  { q: T("Sois 6 y el equipo recibe 3 votos a favor y 3 en contra. ¿Qué pasa?", "Sou 6 i l'equip rep 3 vots a favor i 3 en contra. Què passa?", "There are 6 of you and the team gets 3 for and 3 against. What happens?"),
    options: [T("Se aprueba", "S'aprova", "Approved"), T("Se rechaza", "Es rebutja", "Rejected")], answer: 1,
    why: T("Hace falta más de la mitad; el empate es un rechazo.", "Cal més de la meitat; l'empat és un rebuig.", "You need more than half; a tie is a rejection.") },
  { q: T("Eres de la Resistencia y vas a la misión. ¿Puedes sabotearla?", "Ets de la Resistència i vas a la missió. La pots sabotejar?", "You are Resistance and on the mission. Can you sabotage it?"),
    options: [T("Sí, para probar a otro", "Sí, per provar un altre", "Yes, to test someone"), T("No", "No", "No")], answer: 1,
    why: T("Solo los espías pueden. Un sabotaje siempre señala a un espía.", "Només ho poden fer els espies. Un sabotatge sempre assenyala un espia.", "Only spies can. A sabotage always points to a spy.") },
  { q: T("Con 8 jugadores, en la misión 4 aparece un sabotaje. ¿Resultado?", "Amb 8 jugadors, a la missió 4 apareix un sabotatge. Resultat?", "With 8 players, one sabotage shows up in mission 4. Result?"),
    options: [T("Éxito", "Èxit", "Success"), T("Fracaso", "Fracàs", "Failure")], answer: 0,
    why: T("Con 7 o más, esa misión necesita dos sabotajes.", "Amb 7 o més, aquesta missió necessita dos sabotatges.", "With 7 or more, that mission needs two sabotages.") }
];
