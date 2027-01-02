// Catálogo de guías. Cada juego carga su archivo solo cuando alguien abre su guía.
// colors: [acento, segundo acento, fondo], sacados de la identidad de cada juego.
import { T } from "./guide-kit.js";

export const GUIDES = [
  { id: "mangoless", view: "gameView", name: "MANGOless game", icon: "♪", colors: ["#ffd95a", "#f06bdf", "#150e38"],
    players: T("1 o más jugadores", "1 o més jugadors", "1 or more players"),
    pitch: T("Adivina la canción con el trozo más corto posible.", "Endevina la cançó amb el tros més curt possible.", "Name the song from the shortest clip you can."),
    load: () => import("./games/mangoless.js") },
  { id: "impostor", view: "impostorView", name: "Impostor", icon: "?", colors: ["#f1d27c", "#ff8296", "#121d26"],
    players: T("3 o más jugadores", "3 o més jugadors", "3 or more players"),
    pitch: T("Todos conocen la palabra secreta, menos el impostor.", "Tothom coneix la paraula secreta, menys l'impostor.", "Everyone knows the secret word, except the impostor."),
    load: () => import("./games/impostor.js") },
  { id: "resistance", view: "resistanceView", name: "La resistencia", icon: "R", colors: ["#8be3a8", "#ff8478", "#121a13"],
    players: T("5-10 jugadores", "5-10 jugadors", "5-10 players"),
    pitch: T("Cinco misiones y unos espías que quieren hundirlas.", "Cinc missions i uns espies que les volen enfonsar.", "Five missions, and spies trying to sink them."),
    load: () => import("./games/resistance.js") },
  { id: "wolf", view: "wolfView", name: "Hombres Lobo", icon: "🐺", colors: ["#d9e8c4", "#ff8a80", "#0f1c25"],
    players: T("5-20 jugadores", "5-20 jugadors", "5-20 players"),
    pitch: T("De noche atacan los lobos. De día, la aldea vota.", "De nit ataquen els llops. De dia, el poble vota.", "Wolves strike at night. The village votes by day."),
    load: () => import("./games/wolf.js") },
  { id: "masterword", view: "masterWordView", name: "Palabra maestra", icon: "M", colors: ["#ffdf6b", "#7ccfe6", "#1a2133"],
    players: T("3-7 jugadores", "3-7 jugadors", "3-7 players"),
    pitch: T("Da una pista que nadie más haya pensado.", "Dona una pista que ningú més hagi pensat.", "Give a clue nobody else has thought of."),
    load: () => import("./games/masterword.js") },
  { id: "mind", view: "mindView", name: "Sincronía", icon: "100", colors: ["#a9c1ff", "#d5adff", "#141832"],
    players: T("2-6 jugadores", "2-6 jugadors", "2-6 players"),
    pitch: T("Jugad las cartas en orden, sin decir ni una palabra.", "Jugueu les cartes en ordre, sense dir ni una paraula.", "Play your cards in order, without saying a word."),
    load: () => import("./games/mind.js") },
  { id: "numbers", view: "numbersView", name: "Numbers", icon: "42", colors: ["#ffbe8f", "#ff9069", "#29160e"],
    players: T("2-10 jugadores", "2-10 jugadors", "2-10 players"),
    pitch: T("Todos ven tu número menos tú.", "Tothom veu el teu número menys tu.", "Everyone can see your number but you."),
    load: () => import("./games/numbers.js") },
  { id: "countdown", view: "countdownView", name: "Cuenta Atrás", icon: "💣", colors: ["#7fb2ff", "#ff8592", "#151b30"],
    players: T("6-20 jugadores", "6-20 jugadors", "6-20 players"),
    pitch: T("Dos salas, rehenes y una Bomba que busca al Presidente.", "Dues sales, ostatges i una Bomba que busca el President.", "Two rooms, hostages and a Bomb looking for the President."),
    load: () => import("./games/countdown.js") },
  { id: "belowzero", view: "belowzeroView", name: "Bajo Cero", icon: "−2", colors: ["#a5dfff", "#7fb0ff", "#0d1f38"],
    players: T("2-8 jugadores", "2-8 jugadors", "2-8 players"),
    pitch: T("Cambia cartas a ciegas y suma lo menos posible.", "Canvia cartes a cegues i suma el mínim possible.", "Swap cards blind and score as little as you can."),
    load: () => import("./games/belowzero.js") },
  { id: "emojicode", view: "emojiCodeView", name: "Código Emoji", icon: "🎬", colors: ["#ffd166", "#ff9a7d", "#2b1b30"],
    players: T("2-10 jugadores", "2-10 jugadors", "2-10 players"),
    pitch: T("Cuenta una película solo con emojis.", "Explica una pel·lícula només amb emojis.", "Tell a movie using only emojis."),
    load: () => import("./games/emojicode.js") },
  { id: "wordduel", view: "wordDuelView", name: "Duelo de Palabras", icon: "W", colors: ["#8ed689", "#f0cb55", "#14231a"],
    players: T("2-10 jugadores", "2-10 jugadors", "2-10 players"),
    pitch: T("Tú eliges la palabra que otro tendrá que adivinar.", "Tu tries la paraula que un altre haurà d'endevinar.", "You pick the word someone else has to guess."),
    load: () => import("./games/wordduel.js") },
  { id: "scoreboard", view: "scoreboardView", name: "Tabla de puntuación", icon: "#", colors: ["#93c3f2", "#ffcb66", "#11263f"],
    players: T("Hasta 60 jugadores", "Fins a 60 jugadors", "Up to 60 players"),
    pitch: T("El marcador compartido para cualquier juego de mesa.", "El marcador compartit per a qualsevol joc de taula.", "A shared scoreboard for any tabletop game."),
    load: () => import("./games/scoreboard.js") }
];

export function findGuide(id) {
  return GUIDES.find((guide) => guide.id === id) || null;
}
