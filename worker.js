import {
  WolfGameError,
  authenticateWolfPlayer,
  completeWolfNarration,
  createWolfRoom,
  isWolfHostConnected,
  kickWolfPlayer,
  leaveWolfRoom,
  normalizeWolfIdentity,
  normalizeWolfRoomKey,
  replaceOrJoinWolfPlayer,
  resolveWolfTestViewPlayer,
  restartWolfGame,
  skipWolfPhase,
  startWolfGame,
  startWolfSequence,
  submitWolfAction,
  submitWolfVote,
  touchWolfRoom,
  wolfRoomResponse
} from "./wolf-engine.js";
import {
  MIND_HEARTBEAT_MS,
  MindGameError,
  advanceMindTimedPhases,
  authenticateMindPlayer,
  createMindRoom,
  isMindHostConnected,
  isMindRoomJoinable,
  kickMindPlayer,
  nextMindLevel,
  leaveMindRoom,
  mindRoomResponse,
  normalizeMindIdentity,
  normalizeMindRoomKey,
  pauseMindRoom,
  playMindCard,
  proposeMindStar,
  readyMindPlayer,
  replaceOrJoinMindPlayer,
  restartMindGame,
  startMindGame,
  touchMindRoom,
  voteMindStar
} from "./mind-engine.js";
import {
  NUMBERS_HEARTBEAT_MS,
  NumbersGameError,
  authenticateNumbersPlayer,
  createNumbersRoom,
  dealNumbersRound,
  isNumbersHostConnected,
  isNumbersRoomJoinable,
  joinNumbersRoom,
  leaveNumbersRoom,
  normalizeNumbersIdentity,
  normalizeNumbersRoomKey,
  numbersRoomResponse,
  touchNumbersRoom
} from "./numbers-engine.js";
import {
  COUNTDOWN_HEARTBEAT_MS,
  CountdownGameError,
  applyCountdownAction,
  countdownRoomResponse,
  createCountdownRoom,
  isCountdownHostConnected,
  isCountdownRoomJoinable,
  normalizeCountdownRoomKey,
  readCountdownRoom,
  touchCountdownRoom
} from "./countdown-engine.js";
import {
  BELOWZERO_HEARTBEAT_MS,
  BelowZeroGameError,
  applyBelowZeroAction,
  belowZeroRoomResponse,
  createBelowZeroRoom,
  isBelowZeroHostConnected,
  isBelowZeroRoomJoinable,
  normalizeBelowZeroRoomKey,
  readBelowZeroRoom,
  touchBelowZeroRoom
} from "./belowzero-engine.js";
import {
  WordDuelError,
  advanceWordDuelRound,
  authenticateWordDuelPlayer,
  createWordDuelRoom,
  joinWordDuelRoom as addWordDuelPlayer,
  kickWordDuelPlayer,
  leaveWordDuelPlayer,
  normalizeWordDuelKey,
  restartWordDuelGame,
  startWordDuelGame,
  submitWordDuelGuess,
  submitWordDuelProposal,
  touchWordDuelRoom,
  wordDuelRoomResponse
} from "./word-duel-engine.js";
import {
  EmojiCodeError,
  advanceEmojiCodeTurn,
  authenticateEmojiCodePlayer,
  createEmojiCodeRoom,
  emojiCodeDirectoryEntry,
  emojiCodeRoomResponse,
  isEmojiCodeHostConnected,
  joinEmojiCodeRoom,
  kickEmojiCodePlayer,
  leaveEmojiCodeRoom,
  normalizeEmojiCodeKey,
  resolveEmojiCodeTestViewPlayer,
  rerollEmojiCodeMovie,
  restartEmojiCodeGame,
  searchEmojiCodeMovies,
  startEmojiCodeGame,
  submitEmojiCode,
  submitEmojiCodeGuess,
  submitEmojiCodeTitle,
  touchEmojiCodeRoom
} from "./emoji-code-engine.js";

const jobs = new Map();
const MULTIPLAYER_TEST_IDENTITIES = [
  { name: "Bot Beat", emoji: "\uD83E\uDD41" },
  { name: "Bot Bass", emoji: "\uD83C\uDFB8" },
  { name: "Bot Synth", emoji: "\uD83C\uDFB9" },
  { name: "Bot Vox", emoji: "\uD83C\uDFA4" },
  { name: "Bot Loop", emoji: "\uD83C\uDFA7" },
  { name: "Bot Tempo", emoji: "\u23F1\uFE0F" },
  { name: "Bot Echo", emoji: "\uD83D\uDD0A" },
  { name: "Bot Disco", emoji: "\uD83E\uDE69" },
  { name: "Bot Piano", emoji: "\uD83C\uDFBC" },
  { name: "Bot Radio", emoji: "\uD83D\uDCFB" },
  { name: "Bot Star", emoji: "\u2B50" }
];
const SONG_GROUPS = [
  {
    id: "shadow",
    name: "Shadow Records",
    handle: "shadowrecords3062",
    channelId: "UCd2Q-t7qRvzZiwu39_qJDhQ",
    locked: true,
    image: "https://yt3.googleusercontent.com/ytc/AIdro_nzpA9J9NLCzJF6GIpKUlxqA-V6YCFrE60aOK5q51MxZA=s900-c-k-c0x00ffffff-no-rj",
    fallbackSongs: [
      songFromVideo("cIrEOpJUioI", "Ikalion - Delusional Sadness [SHDR011]", "Shadow Records", "2020-11-07T18:41:20+00:00"),
      songFromVideo("7VRiNlwSyTk", "Ikalion - Lofi Sandbox [SHDR010]", "Shadow Records", "2020-09-07T15:12:13+00:00"),
      songFromVideo("qYR5h4EFp30", "Jake Red - Paris [SHDR009]", "Shadow Records", "2020-07-05T16:42:33+00:00"),
      songFromVideo("iuHwKIZu9fk", "Jake Red - Raining Above The Stars [SHDR008]", "Shadow Records", "2020-05-05T14:01:35+00:00"),
      songFromVideo("Qivj6HspQ9s", "Jake Red - Back Where We Belong [SHDR007]", "Shadow Records", "2017-10-22T17:27:27+00:00"),
      songFromVideo("Edwy5WyPZAw", "Jake Red - Stories Of An Old Winter (Original Mix) [SHDR006]", "Shadow Records", "2017-05-06T16:04:50+00:00"),
      songFromVideo("806qyqyqWf0", "Jake Red - Eclipse [SHDR005]", "Shadow Records", "2017-02-18T19:43:52+00:00"),
      songFromVideo("ygTO7co11AA", "Jake Red - No Problem (Alfred Dj Trancer 140 Remix) [SHDR005]", "Shadow Records", "2017-02-18T19:37:58+00:00"),
      songFromVideo("oQY6qdLrL_Y", "Jake Red - Shadows (DJ Kraus Vocal Edit) [SHDR004]", "Shadow Records", "2016-11-24T16:17:16+00:00"),
      songFromVideo("YMKmzFVYdvk", "Jake Red - Shadows (The Anthem) [SHDR004]", "Shadow Records", "2016-11-05T16:19:25+00:00"),
      songFromVideo("sf2KosMybfo", "Jake Red - Dawn (Alba) [SHDR003]", "Shadow Records", "2016-09-05T12:39:14+00:00"),
      songFromVideo("O0Crrscap9A", "Jake Red - Sunstorm (2016 Edit) [SHDR002]", "Shadow Records", "2016-07-05T16:39:57+00:00"),
      songFromVideo("CvgAxTyT-CM", "Jake Red - Bombs Over Saturn [SHDR001]", "Shadow Records", "2016-05-05T15:36:12+00:00")
    ]
  },
  {
    id: "djkraus",
    name: "DJ Kraus",
    handle: "djkraus",
    channelId: "UCfT_rmhi4QB7xOd1blYDirw",
    songCount: 65,
    image: "https://yt3.googleusercontent.com/Bmcsby8diL-CWloVNsXFSInW11IV0I2Dz2ZTgXXxCKOnPmpM4XJNluDNqQPDIiK71Lmnmj0xm2k=s900-c-k-c0x00ffffff-no-rj",
    fallbackSongs: [
      songFromVideo("BH4nd5qSjUg", "Lights Burn Dimmer Tether", "DJ Kraus", "2026-02-21T16:00:16+00:00"),
      songFromVideo("IVoCVaXBaHY", "Summer on the inside Ma quale idea", "DJ Kraus", "2026-02-20T18:54:41+00:00"),
      songFromVideo("e-Uq3xrHuO4", "Running From Save The World", "DJ Kraus", "2025-04-07T13:44:27+00:00"),
      songFromVideo("hqxgErWfCEU", "See The Light (Phazing Edit)", "DJ Kraus", "2025-04-07T13:43:15+00:00"),
      songFromVideo("z9_AX7MXa8s", "Callaita drum and bass", "DJ Kraus", "2025-01-23T15:01:19+00:00"),
      songFromVideo("YP3HTPFswjk", "Telefono drum and bass", "DJ Kraus", "2025-01-22T15:00:51+00:00"),
      songFromVideo("NWoOne9_fA0", "Stayinit Turn On The Lights again", "DJ Kraus", "2025-01-21T15:00:35+00:00"),
      songFromVideo("YXm3QOaP_mk", "Antidote (Mashup)", "DJ Kraus", "2025-01-20T15:00:42+00:00"),
      songFromVideo("G2my1fgYDQs", "Reptilians Galaxies", "DJ Kraus", "2025-01-19T15:00:30+00:00"),
      songFromVideo("VH4u83_UNMY", "Bliss Years", "DJ Kraus", "2025-01-18T15:00:37+00:00"),
      songFromVideo("6qgQFONwLEI", "Levels vs Good Feeling", "DJ Kraus", "2025-01-17T15:00:09+00:00"),
      songFromVideo("dlTV54WohBA", "Playground Make Me Jump (DJ Kraus Old Collection Mashup)", "DJ Kraus", "2018-05-04T17:44:00+00:00"),
      songFromVideo("Ll_90HP57CI", "Tiesto vs Axwell / Ingrosso - Red Lights Dreamer (DJ Kraus Mashup)", "DJ Kraus", "2018-02-18T23:10:13+00:00"),
      songFromVideo("oFx-aa1UkMw", "Arston & Swanky Tunes vs Vanze & Reunify - Star Warz Angel (DJ Kraus Mashup)", "DJ Kraus", "2017-05-06T22:05:52+00:00"),
      songFromVideo("Z7MyEPPpXPE", "Jax Jones & RAYE vs Will.I.Am - You Don't Know Me Get Your Money (DJ Kraus Mashup)", "DJ Kraus", "2017-02-13T23:46:48+00:00")
    ]
  },
  {
    id: "skrillex",
    name: "Skrillex",
    handle: "Skrillex",
    channelId: "UC_TVqp_SyG6j5hG-xVRy95A",
    locked: true,
    image: "https://yt3.googleusercontent.com/52YIdK9j1ldi4y4i5P5qTKuquNfUXg7fDPgII5MCilGqYkjulqDiKDhF28lALLyRSvIm29F-Rw=s900-c-k-c0x00ffffff-no-rj",
    excludeVideoIds: [
      "0GzAJrz9T4s", "E89B5VEp1pg", "YfpV3al_Q3k", "BI3LNNOKMsA", "U41bONK2V-U",
      "v67VwpKXYZ0", "C9slkeFXogU", "BUULBlDcju4", "BGpzGu9Yp6Y", "btDPtzCGNTE",
      "sgU7XMUyAqY", "D7sQTF8Q1Vc", "YJVmu6yttiw", "ryR9A8-Nl0Q", "86khmc6y1yE",
      "l1NGkTSGoxo", "OGNHLc4FWwA", "YFyVdItksX4", "2cXDgFwE13g", "WSeNSzJ2-Jw",
      "Z9BKRDEScLs", "FyBoPeYKcr0", "6ngYQcxBjmU"
    ],
    fallbackSongs: [
      songFromVideo("0GzAJrz9T4s", "Skrillex & Young Miko - Duro (Official Visualizer)", "Skrillex", "2026-03-27T07:08:08+00:00"),
      songFromVideo("ni2pGkTPLDo", "SKRILLEX LIVE @ ULTRA MUSIC FESTIVAL 2025", "Skrillex", "2025-04-03T07:14:27+00:00"),
      songFromVideo("Xwml50CG6LA", "F*CK U SKRILLEX YOU THINK UR ANDY WARHOL BUT UR NOT!!", "Skrillex", "2025-04-01T16:00:42+00:00"),
      songFromVideo("E89B5VEp1pg", "Skrillex, Hamdi, TAICHU & OFFAIAH - Push", "Skrillex", "2024-05-29T17:20:25+00:00"),
      songFromVideo("n7Mp7_SoU1g", "Our track TAKA is live", "Skrillex", "2024-03-25T21:51:09+00:00"),
      songFromVideo("-Hvwzm8sJBQ", "Full Coachella stream online now", "Skrillex", "2023-10-18T19:08:54+00:00"),
      songFromVideo("QZOjymeDblE", "Pepper @flowdan @LilBabyATL", "Skrillex", "2023-10-13T14:38:39+00:00"),
      songFromVideo("6W7GSc2gVhk", "Flowdan, Lil Baby, & Skrillex - Pepper (Official Audio)", "Skrillex", "2023-10-13T04:00:07+00:00"),
      songFromVideo("Be6Lo8pis74", "BADDERS out now", "Skrillex", "2023-09-29T15:00:09+00:00"),
      songFromVideo("YfpV3al_Q3k", "Skrillex, PEEKABOO, Flowdan, & G-Rex - Badders (Official Audio)", "Skrillex", "2023-08-18T04:00:32+00:00"),
      songFromVideo("wTR-ScwmOXI", "Skrillex & Boys Noize - Fine Day Anthem (Official Audio)", "Skrillex", "2023-08-03T14:37:40+00:00"),
      songFromVideo("IZdIEr0i2LU", "Fine Day Anthem is out Friday", "Skrillex", "2023-07-06T19:00:09+00:00"),
      songFromVideo("T7SvN0dkQps", "Skrillex with Nai Barghouti - XENA (Official Music Video)", "Skrillex", "2023-06-08T17:00:12+00:00")
    ]
  },
  {
    id: "daftpunk",
    name: "Daft Punk",
    handle: "daftpunk",
    channelId: "UC_kRDKYrUlrbtrSiyu5Tflg",
    locked: true,
    image: "https://yt3.googleusercontent.com/XPIjND5mm2nuSIJ6uQyIWLCawnIYSVm6QS0GEN_UNuPLRD5EFa6yCkYrcyLpl3TFuBo6AZynsA=s900-c-k-c0x00ffffff-no-rj",
    excludeVideoIds: [
      "HrymcVOGdMw", "kCynlSzQyoI", "pFGy6IEkKiE", "wrPfhAe0jLE", "K1ZTngbyBrc",
      "U9iOSKobBr4", "bFme4nJl2Fg", "0qpD-w7-DAE", "1FNS4q1bW-k", "o_F_meHFxvY",
      "GXSm7SVuyIM", "zsYCiKmaaIs", "7i6zPwgEBxc", "HZpjQ8Itc3k", "yUmSCb0rDEE",
      "u2wR7IlQ2TA", "6vIOnOLiK-g", "CSkbg3ZbQzA", "Hxa-5BZXsto", "CYKekR6661o",
      "OJvZZu1Jax8", "h0kcWPsbVuw", "DNjRHVKNynM", "S5D7SYiA6w4"
    ],
    fallbackSongs: [
      songFromVideo("ZojLNnGbRgk", "Archive #429 Sahara @ Coachella: April 29, 2006 #daftpunk #coachella", "Daft Punk", "2026-04-29T16:05:32+00:00"),
      songFromVideo("vJs4DsHodhY", "Archive #728", "Daft Punk", "2026-04-07T15:46:51+00:00"),
      songFromVideo("wA7E7Vufn7Q", "Archive #123", "Daft Punk", "2026-03-12T15:59:54+00:00"),
      songFromVideo("o_oirq1zaFE", "Reminder. Human After All Music Video. Watch now. #daftpunk #outnow", "Daft Punk", "2026-03-06T17:01:32+00:00"),
      songFromVideo("mwF-bUX9M8w", "Human After All Official Music Video. Watch now. Link in bio.", "Daft Punk", "2026-02-22T14:25:16+00:00"),
      songFromVideo("UsXubuXq1lM", "Daft Punk - Human After All (Official Music Video)", "Daft Punk", "2026-02-22T14:22:00+00:00"),
      songFromVideo("pZzAYtOP5_8", "Human After All Remixes, on vinyl for the first time ever. Out now.", "Daft Punk", "2025-11-28T17:16:10+00:00"),
      songFromVideo("zHj62zTk4xo", "Daft Punk - Robot Rock (Daft Punk Maximum Overdrive Mix) (Official Audio)", "Daft Punk", "2025-11-27T23:01:24+00:00"),
      songFromVideo("s5NjOW43hJo", "Daft Punk - Human After All (The Juan Maclean Remix) (Official Audio)", "Daft Punk", "2025-11-27T23:01:21+00:00"),
      songFromVideo("ljP5JHeth_w", "Daft Punk - Human After All (Guy-Man After All Justice Remix) (Official Audio)", "Daft Punk", "2025-11-27T23:01:10+00:00"),
      songFromVideo("iuPrdT_CuoI", "Daft Punk - Robot Rock (Soulwax Remix) (Official Audio)", "Daft Punk", "2025-11-27T23:01:05+00:00"),
      songFromVideo("Yuqgz3dVnQM", "Daft Punk - Human After All (Emperor Machine Version) (Official Audio)", "Daft Punk", "2025-11-27T23:01:01+00:00"),
      songFromVideo("cUC4BY7CdY4", "Daft Punk - Technologic (Digitalism Remix) (Official Audio)", "Daft Punk", "2025-11-27T23:01:01+00:00"),
      songFromVideo("erAODxtYVKI", "Daft Punk - Technologic (Vitalic Remix) (Official Audio)", "Daft Punk", "2025-11-27T23:00:55+00:00"),
      songFromVideo("W3HMtXMzRos", "Daft Punk - Human After All (Alter Ego Remix) (Official Audio)", "Daft Punk", "2025-11-27T23:00:49+00:00")
    ]
  },
  {
    id: "espanolo",
    name: "Espa\u00f1olo",
    locked: true,
    preserveSongOrder: true,
    image: "/images/espanolo-cover.jpg",
    fallbackSongs: [
      songFromVideo("nYnLVWXmRm8", "La Oreja de Van Gogh - Rosas", "Espa\u00f1olo"),
      songFromVideo("cx5qVmtfayA", "La Oreja de Van Gogh - La Playa", "Espa\u00f1olo"),
      songFromVideo("4MB0CmrADaU", "La Oreja de Van Gogh - Puedes contar conmigo", "Espa\u00f1olo"),
      songFromVideo("nHxam-MQg-o", "El Canto del Loco - Zapatillas", "Espa\u00f1olo"),
      songFromVideo("mzSI1oUXYxs", "El Canto del Loco - Besos", "Espa\u00f1olo"),
      songFromVideo("rCxLx_3T5GE", "El Canto del Loco - Peter Pan", "Espa\u00f1olo"),
      songFromVideo("NOjgze5Nmzc", "Estopa - Vino Tinto", "Espa\u00f1olo"),
      songFromVideo("EdtwwL-uI8g", "Estopa - Fuente de energia", "Espa\u00f1olo"),
      songFromVideo("GxQjx7FkmNA", "Fito y Fitipaldis - Soldadito Marinero", "Espa\u00f1olo"),
      songFromVideo("iUXs4Nt3Y7Y", "Fito y Fitipaldis - Por la boca vive el pez", "Espa\u00f1olo"),
      songFromVideo("8qz8FqmTsJY", "Fito y Fitipaldis - La casa por el tejado", "Espa\u00f1olo"),
      songFromVideo("qcC92ZnhGQY", "Amaral - Sin ti no soy nada", "Espa\u00f1olo"),
      songFromVideo("HPX-b6ZQD0s", "Amaral - Marta Sebas Guille y los demas", "Espa\u00f1olo"),
      songFromVideo("NFary9e9jo0", "Amaral - El universo sobre mi", "Espa\u00f1olo"),
      songFromVideo("A9UdCLGvjXg", "Pereza - Princesas", "Espa\u00f1olo"),
      songFromVideo("yR_9e1yo9uU", "Pereza - Lady Madrid", "Espa\u00f1olo"),
      songFromVideo("eznXJEjvHbk", "Melendi - Caminando por la vida", "Espa\u00f1olo"),
      songFromVideo("v3-9eDFDAFw", "Melendi - Tu jardin con enanitos", "Espa\u00f1olo"),
      songFromVideo("D9W4DLjmoOM", "Melendi - Destino o casualidad", "Espa\u00f1olo"),
      songFromVideo("gra-sIV1n4U", "David Bisbal - Ave Maria", "Espa\u00f1olo"),
      songFromVideo("vUqYEh5gJ_c", "David Bisbal - Buleria", "Espa\u00f1olo"),
      songFromVideo("SVoNefPBoL0", "David Bisbal - Silencio", "Espa\u00f1olo"),
      songFromVideo("xZHBQjLj_dw", "Chenoa - Cuando tu vas", "Espa\u00f1olo"),
      songFromVideo("PkVBYuaWPPE", "David Bustamante - Dos hombres y un destino", "Espa\u00f1olo"),
      songFromVideo("n-zHCwxtpec", "Andy y Lucas - Son de amores", "Espa\u00f1olo"),
      songFromVideo("mk10O26j5-k", "Alex Ubago - Me muero por conocerte", "Espa\u00f1olo"),
      songFromVideo("rd8ZFtD5rM8", "Nena Daconte - Tenia tanto que darte", "Espa\u00f1olo"),
      songFromVideo("F0rwOsAteXM", "Pablo Alboran - Solamente tu", "Espa\u00f1olo"),
      songFromVideo("yBAx5nBdJqU", "Pablo Alboran - Saturno", "Espa\u00f1olo"),
      songFromVideo("xxhET61yB1A", "Jarabe de Palo - Bonito", "Espa\u00f1olo"),
      songFromVideo("arZZw8NyPq8", "Las Ketchup - Asereje", "Espa\u00f1olo"),
      songFromVideo("kRslNQgxKR4", "King Africa - Bomba", "Espa\u00f1olo"),
      songFromVideo("kMIaYXxLnUA", "Juanes - A Dios le pido", "Espa\u00f1olo"),
      songFromVideo("kRt2sRyup6A", "Juanes - La camisa negra", "Espa\u00f1olo"),
      songFromVideo("voxgN3Dhjuo", "Juanes - Me enamora", "Espa\u00f1olo"),
      songFromVideo("a8Rwz6zBJSE", "Shakira - Suerte", "Espa\u00f1olo"),
      songFromVideo("Dsp_8Lm1eSk", "Shakira - La Tortura", "Espa\u00f1olo"),
      songFromVideo("dzsuE5ugxf4", "Shakira - Waka Waka Esto es Africa", "Espa\u00f1olo"),
      songFromVideo("NUsoVlDFqZg", "Enrique Iglesias - Bailando", "Espa\u00f1olo"),
      songFromVideo("9sg-A-eS6Ig", "Enrique Iglesias - Subeme la radio", "Espa\u00f1olo"),
      songFromVideo("4DO8GsIYfhQ", "Enrique Iglesias - Cuando me enamoro", "Espa\u00f1olo"),
      songFromVideo("kJQP7kiw5Fk", "Luis Fonsi - Despacito", "Espa\u00f1olo"),
      songFromVideo("CCF1_jI8Prk", "Daddy Yankee - Gasolina", "Espa\u00f1olo"),
      songFromVideo("7zp1TbLFPp8", "Don Omar - Danza Kuduro", "Espa\u00f1olo"),
      songFromVideo("vXtJkDHEAAc", "Calle 13 - Atrevete te te", "Espa\u00f1olo"),
      songFromVideo("hXI8RQYC36Q", "Nicky Jam - El perdon", "Espa\u00f1olo"),
      songFromVideo("VMp55KH_3wo", "Gente de Zona - La gozadera", "Espa\u00f1olo"),
      songFromVideo("-UV0QGLmYys", "Carlos Vives y Shakira - La Bicicleta", "Espa\u00f1olo"),
      songFromVideo("NE3IkFadCHM", "Sebastian Yatra - Traicionera", "Espa\u00f1olo"),
      songFromVideo("_gm5piKnrS4", "Morat - Como te atreves", "Espa\u00f1olo"),
      songFromVideo("qKp1f7Vn9dM", "Camilo - Vida de rico", "Espa\u00f1olo"),
      songFromVideo("tbneQDc2H3I", "Karol G y Nicki Minaj - Tusa", "Espa\u00f1olo"),
      songFromVideo("acEOASYioGY", "Bad Bunny - Callaita", "Espa\u00f1olo"),
      songFromVideo("Cr8K88UcO0s", "Bad Bunny - Titi me pregunto", "Espa\u00f1olo"),
      songFromVideo("Rht7rBHuXW8", "Rosalia - Malamente", "Espa\u00f1olo"),
      songFromVideo("p7bfOZek9t4", "Rosalia y J Balvin - Con Altura", "Espa\u00f1olo"),
      songFromVideo("5g2hT4GmAGU", "Rosalia - Despecha", "Espa\u00f1olo"),
      songFromVideo("ZlFri4ez_lE", "C. Tangana - Demasiadas mujeres", "Espa\u00f1olo"),
      songFromVideo("ltmO9XQVdSg", "C. Tangana - Tu me dejaste de querer", "Espa\u00f1olo"),
      songFromVideo("A_g3lMcWVy0", "Quevedo y Bizarrap - Music Sessions 52", "Espa\u00f1olo"),
      songFromVideo("V3FAVbrc598", "Zzoilo y Aitana - Mon Amour Remix", "Espa\u00f1olo"),
      songFromVideo("e8vI0pYLcYU", "Aitana - Vas a quedarte", "Espa\u00f1olo"),
      songFromVideo("-dvftyeRYzM", "Lola Indigo - Ya no quiero na", "Espa\u00f1olo"),
      songFromVideo("sh2lLZBnrfA", "Ana Mena - Madrid City", "Espa\u00f1olo"),
      songFromVideo("-z9qeALR7j0", "Rigoberta Bandini - Ay mama", "Espa\u00f1olo"),
      songFromVideo("1j_dSNUGU-U", "Vicco - Nochentera", "Espa\u00f1olo"),
      songFromVideo("wnJ6LuUFpMo", "J Balvin y Willy William - Mi gente", "Espa\u00f1olo"),
      songFromVideo("y8trd3gjJt0", "Farruko - Pepas", "Espa\u00f1olo"),
      songFromVideo("CFPLIaMpGrY", "Rauw Alejandro - Todo de ti", "Espa\u00f1olo"),
      songFromVideo("YXnjy5YlDwk", "Marc Anthony - Vivir mi vida", "Espa\u00f1olo"),
      songFromVideo("58D3Qh2oDIs", "Tramboliko - A toda velocidad remix", "Espa\u00f1olo"),
      songFromVideo("WHejvUhX6rk", "Yandel y Feid - Yandel 150", "Espa\u00f1olo"),
      songFromVideo("6DRkf3kZMXw", "Ozuna - El Farsante", "Espa\u00f1olo"),
      songFromVideo("3pkaKh5wUEI", "Steve Aoki, Daddy Yankee, Play-N-Skillz y Elvis Crespo - Azukita", "Espa\u00f1olo"),
      songFromVideo("4X4uckVyk9o", "Bad Bunny - DtMF", "Espa\u00f1olo"),
      songFromVideo("bAWQ7B3rRAo", "Aitana - Superestrella", "Espa\u00f1olo"),
      songFromVideo("QCZZwZQ4qNs", "Karol G - Si antes te hubiera conocido", "Espa\u00f1olo"),
      songFromVideo("WCQuf90qf9U", "King Africa - La Bomba", "Espa\u00f1olo"),
      songFromVideo("PTqveg2jlJ8", "King Africa - Paquito el chocolatero", "Espa\u00f1olo"),
      songFromVideo("iaT-o-3aulg", "Melody - El baile del gorila", "Espa\u00f1olo"),
      songFromVideo("GuZzuQvv7uc", "Chayanne - Torero", "Espa\u00f1olo"),
      songFromVideo("iyl0ocEW7-Q", "Sebastian Yatra - Tacones rojos", "Espa\u00f1olo"),
      songFromVideo("w7pjt9ZH3NM", "Rosalia - La Perla", "Espa\u00f1olo")
    ]
  },
  {
    id: "30-aniversario",
    name: "30 Aniversario",
    locked: true,
    preserveSongOrder: true,
    image: "https://i.ytimg.com/vi/UqyT8IEBkvY/hqdefault.jpg",
    fallbackSongs: [
      songFromVideo("UqyT8IEBkvY", "Bruno Mars - 24K Magic (Official Music Video)", "30 Aniversario"),
      songFromVideo("QYh6mYIJG2Y", "Ariana Grande - 7 rings (Official Video)", "30 Aniversario"),
      songFromVideo("vBynw9Isr28", "Lady Gaga - Abracadabra (Official Music Video)", "30 Aniversario"),
      songFromVideo("GEo7W-uJNkc", "Accidentally In Love (From \"Shrek 2\" Soundtrack)", "30 Aniversario"),
      songFromVideo("FTQbiNvZqaY", "Toto - Africa (Official HD Video)", "30 Aniversario"),
      songFromVideo("ABfQuZqq8wg", "Ain\u0027t No Mountain High Enough", "30 Aniversario"),
      songFromVideo("hcm55lU9knw", "Michel Teló - Ai Se Eu Te Pego - Ao Vivo", "30 Aniversario"),
      songFromVideo("niqrrmev4mA", "Lady Gaga - Alejandro (Official Music Video)", "30 Aniversario"),
      songFromVideo("bAVKp0X9JnQ", "Sasha Lopez \u0026 Andrea D Ft Broono - All My People OFFICIAL VIDEO HD", "30 Aniversario"),
      songFromVideo("450p7goxZqg", "John Legend - All of Me (Official Video)", "30 Aniversario"),
      songFromVideo("L_jWHffIx5E", "Smash Mouth - All Star", "30 Aniversario"),
      songFromVideo("GPoPKwXybY4", "Stromae - Alors On Danse (Radio Edit) [Audio HQ]", "30 Aniversario"),
      songFromVideo("cGmZP635fQU", "Inna Amazing Radio Edit", "30 Aniversario"),
      songFromVideo("Ee_uujKuJMI", "Green Day - American Idiot [Official Music Video] [4K Upgrade]", "30 Aniversario"),
      songFromVideo("ekr2nIex040", "ROSÉ, Bruno Mars - APT.", "30 Aniversario"),
      songFromVideo("vXtJkDHEAAc", "Calle 13 - Atrevete te te (Explicit)", "30 Aniversario"),
      songFromVideo("k85mRPqvMbE", "Crazy Frog - Axel F (Official Video)", "30 Aniversario"),
      songFromVideo("-z9qeALR7j0", "Rigoberta Bandini - Ay Mamá", "30 Aniversario"),
      songFromVideo("C-u5WLJ9Yk4", "Britney Spears - ...Baby One More Time (Official Video)", "30 Aniversario"),
      songFromVideo("DyDfgMOUjCI", "Billie Eilish - bad guy", "30 Aniversario"),
      songFromVideo("qrO4YZeyl0I", "Lady Gaga - Bad Romance (Official Music Video)", "30 Aniversario"),
      songFromVideo("iaGjz4dtr3o", "Bakermat - Baianá", "30 Aniversario"),
      songFromVideo("xiWtqVtd1Oo", "Paradisio ft Maria Garcia \u0026 Dj Patrick Samoy - Bailando (Official 4K Video)", "30 Aniversario"),
      songFromVideo("9m6ogS57sc8", "Juan Magán - Bailando por Ahi", "30 Aniversario"),
      songFromVideo("YJVmu6yttiw", "SKRILLEX - Bangarang feat. Sirah [Official Music Video]", "30 Aniversario"),
      songFromVideo("ZyhrYis509A", "Aqua - Barbie Girl (Official Music Video)", "30 Aniversario"),
      songFromVideo("NUTGr5t3MoY", "Green Day - Basket Case [Official Music Video] (4K Upgrade)", "30 Aniversario"),
      songFromVideo("WuBP0lmULD8", "DAVE RODGERS / BEAT OF THE RISING SUNOfficial Lyric VideoD/INITIAL D", "30 Aniversario"),
      songFromVideo("DwpedKWwS3w", "Jeff Mills - The Bells", "30 Aniversario"),
      songFromVideo("_WkzhhO21s8", "Fred again.. - Billie (Loving Arms) (23 July 2021)", "30 Aniversario"),
      songFromVideo("JEmbyx8NLxA", "Calvin Harris, Clementine Douglas - Blessings (Official Video)", "30 Aniversario"),
      songFromVideo("XKRx6V7bqQI", "Pendulum - Blood Sugar Live At Brixton Academy", "30 Aniversario"),
      songFromVideo("yyDUC1LUXSU", "Robin Thicke - Blurred Lines ft. T.I., Pharrell", "30 Aniversario"),
      songFromVideo("e-IWRmpefzE", "Knife Party - \u0027Bonfire\u0027", "30 Aniversario"),
      songFromVideo("a_UqAMQT_LE", "Manu Chao - Bongo Bong (Official Audio)", "30 Aniversario"),
      songFromVideo("GjXpOolPUBc", "Born Slippy (Nuxx) (Radio Edit)", "30 Aniversario"),
      songFromVideo("sfNjVHWqJdM", "A.M.C - Brazil", "30 Aniversario"),
      songFromVideo("v2H4l9RpkwM", "Linkin Park - Breaking the Habit", "30 Aniversario"),
      songFromVideo("Nj2U6rhnucI", "Dua Lipa - Break My Heart (Official Video)", "30 Aniversario"),
      songFromVideo("30w8DyEJ__0", "Arctic Monkeys - Brianstorm (Official Video)", "30 Aniversario"),
      songFromVideo("JnfyjwChuNU", "Red Hot Chili Peppers - By The Way [Official Music Video]", "30 Aniversario"),
      songFromVideo("G6AcBEz3Qxg", "DNCE - Cake By The Ocean (Lyrics)", "30 Aniversario"),
      songFromVideo("F57P9C4SAW4", "Katy Perry - California Gurls (Official Music Video) ft. Snoop Dogg", "30 Aniversario"),
      songFromVideo("YlUKcNNmywk", "Red Hot Chili Peppers - Californication (Official Music Video) [HD UPGRADE]", "30 Aniversario"),
      songFromVideo("iWDxMpLvaUE", "Calling (Spider-Man: Across the Spider-Verse)", "30 Aniversario"),
      songFromVideo("8DyziWtkfBw", "Red Hot Chili Peppers - Can\u0027t Stop [Official Music Video]", "30 Aniversario"),
      songFromVideo("Fexz4MGLphw", "EL CHOMBO X MAFFIO X SHELOW SHAQ feat. ANDYS VAL - CHACARRON 3.0 (Official Music Video)", "30 Aniversario"),
      songFromVideo("2vjPBrBU-TM", "Sia - Chandelier (Official Video)", "30 Aniversario"),
      songFromVideo("CC5ca6Hsb2Q", "Robert Miles - Children [Dream Version]", "30 Aniversario"),
      songFromVideo("Cw0nkxFhpoM", "Benny Benassi ft. Gary Go - Cinema (Skrillex Remix) (Official Video)", "30 Aniversario"),
      songFromVideo("BcLO9GD41V0", "Clausura (Instrumental)", "30 Aniversario"),
      songFromVideo("5X5q3d5RvV8", "SHEE - Close My Eyes (music video)", "30 Aniversario"),
      songFromVideo("88gZ5bw7GU4", "Club Can\u0027t Handle Me (feat. David Guetta) (From the Step Up 3D Soundtrack)", "30 Aniversario"),
      songFromVideo("p7bfOZek9t4", "ROSALÍA, J Balvin, El Guincho - Con Altura", "30 Aniversario"),
      songFromVideo("IWELYcYYhWc", "Don Patricio, Cruz Cafuné - Contando Lunares (feat. Cruz Cafuné)", "30 Aniversario"),
      songFromVideo("7_swad52vEo", "Atmozfears \u0026 Sound Rush - Country Roads (Extended Mix)", "30 Aniversario"),
      songFromVideo("cE0wfjsybIQ", "Noisestorm - Crab Rave (Official Music Video)", "30 Aniversario"),
      songFromVideo("TmKh7lAwnBI", "Bad Bunny, JHAYCO - DÁKITI", "30 Aniversario"),
      songFromVideo("JWRlTezTF2k", "Trueno - DANCE CRIP (Video Oficial)", "30 Aniversario"),
      songFromVideo("OiC1rgCPmUQ", "Dua Lipa - Dance The Night (From Barbie The Album) [Official Music Video]", "30 Aniversario"),
      songFromVideo("0yBnIUX0QAE", "Toploader - Dancing in the Moonlight (Official Video)", "30 Aniversario"),
      songFromVideo("xFrGuyw1V8s", "ABBA - Dancing Queen (Official Music Video)", "30 Aniversario"),
      songFromVideo("JmatCSqYu38", "Don Omar, Lucenzo - Danza Kuduro", "30 Aniversario"),
      songFromVideo("MgQPSSU1S2s", "Knock2 - dashstar* (Official Music Video)", "30 Aniversario"),
      songFromVideo("zr_c5rqvSg4", "INNA - Deja Vu (feat. Bob Taylor) [Official Music Video]", "30 Aniversario"),
      songFromVideo("5g2hT4GmAGU", "ROSALÍA - DESPECHÁ", "30 Aniversario"),
      songFromVideo("0-p5EbAsxUM", "Rihanna - Diamonds", "30 Aniversario"),
      songFromVideo("kPa7bsKwL-c", "Lady Gaga, Bruno Mars - Die With A Smile (Official Music Video)", "30 Aniversario"),
      songFromVideo("WkL7Fkigfn8", "ABBA - Does Your Mother Know", "30 Aniversario"),
      songFromVideo("oygrmJFKYZY", "Dua Lipa - Don\u0027t Start Now (Official Music Video)", "30 Aniversario"),
      songFromVideo("yd8jh9QYfEs", "Rihanna - Don\u0027t Stop The Music", "30 Aniversario"),
      songFromVideo("i0vFid2tKbI", "Pitbull - Don\u0027t Stop The Party ft. TJR", "30 Aniversario"),
      songFromVideo("2CGF_Z3yZAo", "Jason Derulo - Don\u0027t Wanna Go Home (Official Video)", "30 Aniversario"),
      songFromVideo("4X4uckVyk9o", "Bad Bunny - DtMF (Letra)", "30 Aniversario"),
      songFromVideo("g3lAAsaiT8g", "Echa Pa\u0027lla (Manos Pa\u0027rriba)", "30 Aniversario"),
      songFromVideo("hECrIvrALkI", "Osmani Garcia \"La Voz\" Ft  Pitbull, Sensato - El Taxi (Official Video)", "30 Aniversario"),
      songFromVideo("eVli-tstM5E", "Sabrina Carpenter - Espresso", "30 Aniversario"),
      songFromVideo("xPsiB9GlgKQ", "Everybody (Backstreet\u0027s Back) (Radio Edit)", "30 Aniversario"),
      songFromVideo("HyHNuVaZJ-k", "Gorillaz - Feel Good Inc. (Official Video)", "30 Aniversario"),
      songFromVideo("ozv4q2ov3Mk", "Calvin Harris - Feels (Official Video) ft. Pharrell Williams, Katy Perry, Big Sean", "30 Aniversario"),
      songFromVideo("5jlI4uzZGjU", "Pitbull - Feel This Moment (Official Video) ft. Christina Aguilera", "30 Aniversario"),
      songFromVideo("zZPvME8H2Oo", "Mägo de Oz - Fiesta Pagana", "30 Aniversario"),
      songFromVideo("HMqgVXSvwGo", "Pitbull - Fireball (Official Video) ft. John Ryan", "30 Aniversario"),
      songFromVideo("psuRGfAaju4", "Owl City - Fireflies (Official Music Video)", "30 Aniversario"),
      songFromVideo("KSbwHzlcgs8", "Katy Perry - Firework (Lyrics)", "30 Aniversario"),
      songFromVideo("k4V3Mo61fJM", "Coldplay - Fix You (Official Video)", "30 Aniversario"),
      songFromVideo("G7KNmW9a75Y", "Miley Cyrus - Flowers (Official Video)", "30 Aniversario"),
      songFromVideo("3OnnDqH6Wj8", "Flo Rida - Good Feeling [Official Video]", "30 Aniversario"),
      songFromVideo("H7HmzwI67ec", "Owl City \u0026 Carly Rae Jepsen - Good Time", "30 Aniversario"),
      songFromVideo("sEgXQJgYxoE", "INNA - Good Time (feat. Pitbull) | Official Music Video", "30 Aniversario"),
      songFromVideo("C7dPqrmDWxs", "Pharrell Williams - Happy (from Despicable Me 2) [Ballroom Version]", "30 Aniversario"),
      songFromVideo("7cPhKwRF4oY", "Salvatore Ganacci - Heartbass (feat. Tommy Cash) [Official Audio]", "30 Aniversario"),
      songFromVideo("6Cp6mKbRTQY", "Avicii - Hey Brother", "30 Aniversario"),
      songFromVideo("DUT5rEU6pqM", "Shakira - Hips Don\u0027t Lie (featuring Wyclef Jean) (Official 4K Video) ft. Wyclef Jean", "30 Aniversario"),
      songFromVideo("Vh_3zdmaHbk", "Inna - Hot (Official Video HD)", "30 Aniversario"),
      songFromVideo("tAp9BKosZXs", "Katy Perry - I Kissed A Girl (Official Music Video)", "30 Aniversario"),
      songFromVideo("8F8nBXEYP2g", "Pitbull - I Know You Want Me (Calle Ocho)", "30 Aniversario"),
      songFromVideo("vx2u5uUu3DE", "Bon Jovi - It\u0027s My Life (Official Music Video)", "30 Aniversario"),
      songFromVideo("4fndeDfaWCg", "Backstreet Boys - I Want It That Way (Official HD Video)", "30 Aniversario"),
      songFromVideo("k04tX2fvh0o", "Guns N\u0027 Roses - Knockin\u0027 On Heaven\u0027s Door (Visualizer)", "30 Aniversario"),
      songFromVideo("e-CEd6xrRQc", "ROSALÍA, The Weeknd - LA FAMA", "30 Aniversario"),
      songFromVideo("GBw8-_INgrU", "El Canto del Loco - La Madre De Jose", "30 Aniversario"),
      songFromVideo("w15oWDh02K4", "GIGI D\u0027AGOSTINO - L\u0027AMOUR TOUJOURS ( OFFICIAL VIDEO )", "30 Aniversario"),
      songFromVideo("fLexgOxsZu0", "Bruno Mars - The Lazy Song (Official Music Video)", "30 Aniversario"),
      songFromVideo("rn9AQoI7mYU", "Major Lazer, MØ, DJ Snake - Lean On (feat. MØ \u0026 DJ Snake)", "30 Aniversario"),
      songFromVideo("XEhKSc52QqY", "Avicii - Levels (Radio Edit)", "30 Aniversario"),
      songFromVideo("TUVcZfQe-Kw", "Dua Lipa - Levitating Featuring DaBaby (Official Music Video)", "30 Aniversario"),
      songFromVideo("6md5RSnVUuo", "MIKA - Lollipop (Official Music Video)", "30 Aniversario"),
      songFromVideo("BC19kwABFwc", "Dua Lipa - Love Again (Official Music Video)", "30 Aniversario"),
      songFromVideo("ctutQRq76bU", "Bad Bunny - MALDITA POBREZA", "30 Aniversario"),
      songFromVideo("NFSyl3pwa-A", "La Pegatina - Mari Carmen (videoclip oficial)", "30 Aniversario"),
      songFromVideo("I7HahVwYpwo", "The Black Eyed Peas - Meet Me Halfway (Official Music Video)", "30 Aniversario"),
      songFromVideo("7K7Sl0FPsVo", "Bad Bunny - Me Fui de Vacaciones", "30 Aniversario"),
      songFromVideo("NUVCQXMUVnI", "David Guetta Feat. Kid Cudi - Memories (Official Video)", "30 Aniversario"),
      songFromVideo("saGYMhApaH8", "Bad Bunny (ft. Chencho Corleone) - Me Porto Bonito (Official Video) | Un Verano Sin Ti", "30 Aniversario"),
      songFromVideo("LCH1AsUydSc", "Swedish House Mafia - Miami 2 Ibiza ft. Tinie Tempah", "30 Aniversario"),
      songFromVideo("eQCpjOBJ5UQ", "ROSALÍA - Milionària", "30 Aniversario"),
      songFromVideo("961v0E3b01g", "Calvin Harris, Ellie Goulding - Miracle (Official Video)", "30 Aniversario"),
      songFromVideo("_PJvpq8uOZM", "Bad Bunny - MONACO", "30 Aniversario"),
      songFromVideo("o2tdLOK7-PE", "Zzoilo \u0026 Aitana - Mon Amour Remix (Letra/Lyrics)", "30 Aniversario"),
      songFromVideo("ETxmCCsMoD0", "ABBA - Money, Money, Money (Official Music Video)", "30 Aniversario"),
      songFromVideo("smqhSl0u_sI", "Kendrick Lamar - Money Trees (Feat. Jay Rock)", "30 Aniversario"),
      songFromVideo("1_4ELAxKrDc", "Tiësto, Ava Max - The Motto", "30 Aniversario"),
      songFromVideo("iEPTlhBmwRg", "Maroon 5 - Moves Like Jagger ft. Christina Aguilera (Official Music Video) ft. Christina Aguilera", "30 Aniversario"),
      songFromVideo("bZxrIoCPsOc", "Sia - Move Your Body (Alan Walker Remix - Official Audio)", "30 Aniversario"),
      songFromVideo("dQw4w9WgXcQ", "Rick Astley - Never Gonna Give You Up (Official Video) (4K Remaster)", "30 Aniversario"),
      songFromVideo("k2qgadSvNyU", "Dua Lipa - New Rules (Official Music Video)", "30 Aniversario"),
      songFromVideo("QZXc39hT8t4", "Dr. Dre - The Next Episode (Official Music Video) ft. Snoop Dogg, Kurupt, Nate Dogg", "30 Aniversario"),
      songFromVideo("GzU8KqOY8YA", "Sean Paul - No Lie ft. Dua Lipa", "30 Aniversario"),
      songFromVideo("04mfKJWDSzI", "Gorillaz - On Melancholy Hill (Official Video)", "30 Aniversario"),
      songFromVideo("1JHXn0LWx50", "Alan Walker, Sabrina Carpenter \u0026 Farruko - On My Way (Da Tweekaz Remix)", "30 Aniversario"),
      songFromVideo("t4H_Zoh7G5A", "Jennifer Lopez, Pitbull - On The Floor (Official Music Video)", "30 Aniversario"),
      songFromVideo("CduA0TULnow", "Britney Spears - Oops!...I Did It Again (Official HD Video)", "30 Aniversario"),
      songFromVideo("tK4ioPhpal4", "BAD BUNNY x DON OMAR - PA\u0027 ROMPERLA | LAS QUE NO IBAN A SALIR (Official Audio)", "30 Aniversario"),
      songFromVideo("v5_SYkFpFiY", "PESO PLUMA || BZRP Music Sessions #55/66", "30 Aniversario"),
      songFromVideo("9HDEHj2yzew", "Dua Lipa - Physical (Official Video)", "30 Aniversario"),
      songFromVideo("bESGLojNYSo", "Lady Gaga - Poker Face (Official Music Video)", "30 Aniversario"),
      songFromVideo("RxKVWs_qYBk", "C. Tangana, ROSALÍA - Antes de Morirme - feat. ROSALÍA", "30 Aniversario"),
      songFromVideo("ZaI2IlHwmgQ", "The Black Eyed Peas - Pump It (Official Music Video)", "30 Aniversario"),
      songFromVideo("6HhzIn8I4ak", "Pursuit of Happiness (Steve Aoki Remix) - Kid Cudi AUDIO", "30 Aniversario"),
      songFromVideo("w3viBe2Q0P8", "Imagine Dragons - Radioactive (Lyric Video)", "30 Aniversario"),
      songFromVideo("ATs8p464vt8", "Pitbull - Rain Over Me ft. Marc Anthony", "30 Aniversario"),
      songFromVideo("HO73gUhiYe0", "RESIDENTE || BZRP Music Sessions #49/66", "30 Aniversario"),
      songFromVideo("6o7bCAZSxsg", "ROSALÍA - SAOKO", "30 Aniversario"),
      songFromVideo("kYtGl1dX5qI", "will.i.am - Scream \u0026 Shout ft. Britney Spears", "30 Aniversario"),
      songFromVideo("Gs069dndIYk", "Earth, Wind \u0026 Fire - September (Official HD Video)", "30 Aniversario"),
      songFromVideo("AmuKdoe8MvI", "Pitbull - Shake Senora (Audio) ft. T-Pain, Sean Paul", "30 Aniversario"),
      songFromVideo("JGwWNGJdvx8", "Ed Sheeran - Shape of You (Official Music Video)", "30 Aniversario"),
      songFromVideo("SbUBMklQSVU", "Sean Paul - She Doesn\u0027t Mind (Official Video)", "30 Aniversario"),
      songFromVideo("WxEUCd3Ko5g", "Michael Jackson - Smooth Criminal (2012 Remaster)", "30 Aniversario"),
      songFromVideo("SGyOaCXr8Lw", "The Rolling Stones - Start Me Up - Official Promo", "30 Aniversario")

    ]
  }
];
// Locked song snapshots generated from filtered-artists.xls on 2026-06-04.
const LOCKED_SONG_SNAPSHOTS = {
  skrillex: [
    ["6W7GSc2gVhk", "Flowdan, Lil Baby, & Skrillex - Pepper (Official Audio)", 149],
    ["8aScLKxAVXI", "Foreign Beggars feat Skrillex - 'Still Gettin It'", 241],
    ["ZF75ebW68vU", "Fucking Die 1", 233],
    ["Kvnwnf9UftA", "Hikaru Utada & Skrillex - Face My Fears [Official Video]", 218],
    ["EpJtK7sDZqI", "Jack \u00dc on Mad Decent Boat Party", 446],
    ["US7wauHA8MI", "Kaskade & Skrillex - Lick It", 215],
    ["sR-ZBWzxfkI", "Korn 'Narcissistic Cannibal (feat Skrillex and Kill the Noise)'", 195],
    ["AQdkP1sWuP4", "Mc Lan, Skrillex, TroyBoi - Malokera (feat. Ludmilla & Ty Dolla $ign) [Official Audio]", 195],
    ["Mxwr20HFQsA", "My Name Is Skrillex (HQ)", 272],
    ["d6WoNmDzNCM", "Noisia & Skrillex - Horizon [Official Audio]", 328],
    ["cuyKeH8rYOg", "RL Grime, What So Not, and Skrillex - Waiting", 237],
    ["dcLaYwl48v0", "RUFFNECK (FULL FLEX) - SKRILLEX", 227],
    ["Nw-YjVp_ibQ", "SKRILLEX -  SCATTA (FEAT FOREIGN BEGGARS AND BARE NOIZE)", 235],
    ["PzEgrNigZdw", "SKRILLEX - ALL I ASK OF YOU (FEAT PENNY)", 341],
    ["6JYIGclVQdw", "Skrillex - All Is Fair in Love and Brostep with Ragga Twins [AUDIO]", 250],
    ["cR2XilcGYOo", "Skrillex - Bangarang (Ft. Sirah) [Official Audio]", 217],
    ["gvx5QM8nrZA", "SKRILLEX - CAT RATS", 305],
    ["Nu3cezCkzf4", "Skrillex - Coast Is Clear with Chance The Rapper and the Social Experiment [AUDIO]", 244],
    ["m7ot7fnFyuk", "Skrillex - Dirty Vibe with Diplo, G-Dragon from Big Bang and CL from 2NE1 [AUDIO]", 207],
    ["hwsXo6fsmso", "Skrillex - Ease My Mind with Niki & The Dove [AUDIO]", 303],
    ["Aa2RSFYcoko", "Skrillex - Fire Away with Kid Harpoon [AUDIO]", 342],
    ["TYYyMu3pzL4", "Skrillex - First Of The Year (Equinox) [Official Audio]", 262],
    ["Ka7wBGFSuSE", "SKRILLEX - FUCK THAT [OFFICIAL VIDEO]", 315],
    ["QM6OwLTpO9s", "Skrillex - Fuji Opener (feat. Alvin Risk) [Official Audio]", 184],
    ["F21aifX0lZY", "Skrillex - Kill Everybody (Official Audio)", 301],
    ["jB-zsM6aPPo", "Skrillex - Kliptown Empyrean [Official Audio]", 227],
    ["B_8xfmxea2M", "Skrillex - Leaving", 292],
    ["ziVSiaZZVvI", "Skrillex - Lost Footage", 287],
    ["2dYFJdQf7rs", "Skrillex - Mumbai Power (feat. Beam) [Official Audio]", 174],
    ["8eJDTcDUQxQ", "Skrillex - Ragga Bomb Ft. Ragga Twins (Official Music Video)", 268],
    ["DpS7nCweYZI", "Skrillex - Reptile", 237],
    ["eOofWzI3flA", "Skrillex - Rock n Roll (Will Take You to the Mountain)", 274],
    ["_t2TzJOyops", "Skrillex - Ruffneck - FULL Flex [Music Video]", 215],
    ["WbRn-UYzyfE", "Skrillex - Scary Bolly Dub", 229],
    ["6t7wQ2BLBUg", "Skrillex - Stranger with KillaGraham from Milo and Otis and Sam Dew [AUDIO]", 291],
    ["-e_3Cg9GZFU", "Skrillex - Summit (feat. Ellie Goulding) [Video by Pilerats]", 371],
    ["PoTp-TaOf_0", "Skrillex - The Reason", 262],
    ["fq-geJ9UwG4", "SKRILLEX - WITH YOU, FRIENDS (LONG DRIVE)", 390],
    ["nOqUvLmwfTg", "Skrillex & Alvin Risk - Try It Out (Neon Mix) [AUDIO]", 230],
    ["O82EJD7WLQs", "Skrillex & BEAM - Selecta [Official Visualizer]", 191],
    ["dy2CMS5Hw7I", "Skrillex & Bibi Bourelly - Painting Rainbows [Official Visualizer]", 196],
    ["0i4gZ9IE2CI", "Skrillex & Bladee - Real Spring (Official Music Video)", 130],
    ["pP-GzB6kDx8", "Skrillex & Bobby Raps - Don't Leave Me Like This [Official Visualizer]", 103],
    ["wTR-ScwmOXI", "Skrillex & Boys Noize - Fine Day Anthem (Official Audio)", 194],
    ["PR_u9rvFKzE", "Skrillex & Damian \"Jr Gong\" Marley - \"Make It Bun Dem\" [Audio]", 214],
    ["bU8jSpyHesU", "SKRILLEX & DIPLO - NEW YEAR'S EVE AT MADISON SQ\u00dcARE GARDEN", 100],
    ["iesesSa1040", "Skrillex & Eli Keszler - A Street I Know [Official Visualizer]", 216],
    ["6g4N_9gPKUw", "Skrillex & Habstrakt - Chicken Soup", 208],
    ["jHyvlBDv3CI", "Skrillex & JAUZ - SQUAD OUT! feat. Fatman Scoop", 248],
    ["swDMu59Pbfc", "Skrillex & Kid Cudi - Summertime [Official Visualizer]", 132],
    ["R8i6VZ1vIY8", "Skrillex & Kill The Noise - Recess Ft. Fatman Scoop and Michael Angelakos (Official Audio)", 238],
    ["DUlaQurAe4s", "Skrillex & MUST DIE! - VIP's", 227],
    ["r-SurvChGFk", "Skrillex & Poo Bear - Would You Ever (Official Music Video)", 222],
    ["ZkqyIoYAXV8", "Skrillex & Rick Ross - Purple Lamborghini [Official Video]", 262],
    ["YF_hpv-vcgY", "Skrillex & Starrah - Good Space [Official Visualizer]", 133],
    ["CODiSh4j1ps", "Skrillex & Swae Lee- Mixed Signals [Official Visualizer]", 167],
    ["_6r7-hnwAWY", "Skrillex & Team EZY (ft. NJOMZA) - Pretty Bye Bye", 223],
    ["nUA8OzQxGxE", "SKRILLEX & THE DOORS - BREAKN' A SWEAT", 304],
    ["ph9OpHxkjI4", "Skrillex & Wiwek - Killa ft. Elliphant [Official Video]", 227],
    ["6L4aPgII47U", "SKRILLEX @ GLASTONBURY 2014", 259],
    ["3PZ93k9YJzc", "SKRILLEX + ALVIN RISK - TRY IT OUT (TRY HARDER MIX)", 287],
    ["4MQQCFaV2fM", "Skrillex with Bobby Raps - Leave Me Like This", 189],
    ["T7SvN0dkQps", "Skrillex with Nai Barghouti - XENA (Official Music Video)", 275],
    ["0owbEh54SjY", "Skrillex x FLEUR&MANU \u2013 Doompy Poomp (Official Video)", 199],
    ["IPZ6AGg1vfs", "Skrillex, Aluna, & Kito - Inhale Exhale [Official Visualizer]", 206],
    ["orON3Q_IURs", "Skrillex, Bibi Bourelly, & Sonny Moore  - Don't Get Too Close", 245],
    ["nwW5H7wTKoA", "Skrillex, Boys Noize, Ty Dolla $ign - Midnight Hour (Dub Mix) [Official Audio]", 343],
    ["B9k1ma-WoAQ", "Skrillex, Boys Noize, Ty Dolla $ign - Midnight Hour [Official Audio]", 200],
    ["YQ_W621m9ZE", "Skrillex, Corbin, & Chief Keef- Bad for Me [Official Visualizer]", 174],
    ["kCH94dgtAbw", "Skrillex, Flowdan, BEAM, & PEEKABOO - Hydrate [Official Visualizer]", 216],
    ["i8Vgo5S-_NM", "Skrillex, Fred again.. & Flowdan - Rumble [Official Music Video]", 150],
    ["_Rmhg_GmE5c", "Skrillex, Joker, & Sleepnet - Tears [Official Visualizer]", 186],
    ["cds_rfHsJ3Y", "Skrillex, Justin Bieber & Don Toliver - Don't Go (Official Music Video)", 168],
    ["xkejbXejA-0", "Skrillex, Missy Elliott, & Mr. Oizo - RATATA [Official Visualizer]", 127],
    ["ikIcl2q3oP8", "Skrillex, PinkPantheress & Trippie Redd - Way Back [Official Audio]", 120],
    ["V-gGLTPxEhE", "Skrillex, Porter Robinson, & Bibi Bourelly - Still Here (with the ones that i came with)", 304],
    ["BGfSSsGiTNc", "Skrillex, Prentiss, & Anthony Green - 3am [Official Visualizer]", 207],
    ["zliasEkWx0M", "Skrillex, Starrah & Four Tet - Butterflies (Official Music Video)", 191],
    ["3Qs7IM9nZxc", "Skrillex, Swae Lee, Siiickbrain, & Posij - TOO BIZARRE (juked) [Official Visualizer]", 209],
    ["0stc0duKiHs", "Skrillex, Yung Lean, & Bladee - Ceremony [Official Video]", 193],
    ["vXhmyyXFd5I", "The Disco Rangers Bus (Knows How To Rock N Roll)", 212],
    ["RviOwY0OKyE", "The Game & Skrillex - \u201cEl Chapo\u201d", 221],
    ["yRQZGBzfE8w", "Wild For The Night - A$AP Rocky feat. Skrillex and Birdy Nam Nam", 213],
    ["UQ13nr6urIo", "Yogi & Skrillex - Burial (feat. Pusha T, Moody Good, TrollPhace) [Official Video]", 239]
  ],
  daftpunk: [
    ["PXYeARRyDWk", "Daft Punk - Human After All (Official Audio)", 320],
    ["asWlF4cH-9w", "Daft Punk - The Brainwasher (Erol Alkan's Horrorhouse Dub) (Official Audio)", 365],
    ["0Q7_ZQmqVa0", "Daft Punk - Technologic (Basement Jaxx Kontrol Mixx) (Official Audio)", 332],
    ["ZbbTmR6Xaag", "Daft Punk - Contact (Official Music Video)", 288],
    ["UeZG0viNAjM", "Daft Punk - Make Love (Official Audio)", 290],
    ["StACmxSQKY8", "Daft Punk - Television Rules the Nation (Official Music Video)", 193],
    ["s4MQku9Mkwc", "Daft Punk - Something About Us (Love Theme from Interstella 5555) (Official Audio)", 135],
    ["wOEwqc2H57E", "Daft Punk - One More Time (Romanthony's Unplugged) (Official Audio)", 221],
    ["g30oA4GUfEg", "Daft Punk - Aerodynamite (Official Audio)", 469],
    ["FemuqkKWK4A", "Daft Punk - Too Long (Gonzales Version) (Official Audio)", 194],
    ["-nnnK8FnZ0M", "Daft Punk - Harder, Better, Faster, Stronger (Jess & Crabbe Mix) (Official Audio)", 361],
    ["HU7KlDJVINc", "Daft Punk - Ouverture (Official Audio)", 161],
    ["v9j_blPbiUk", "Daft Punk - Give Life Back to Music (Drumless Edition) (Official Audio)", 276],
    ["RrUa-lm4BMY", "Daft Punk - Lose Yourself to Dance (Drumless Edition) (Audio) ft. Pharrell Williams", 356],
    ["a5uQMwRMHcs", "Daft Punk - Instant Crush (Official Video) ft. Julian Casablancas", 340],
    ["SSM4fCuCeAk", "Daft Punk - The Game of Love (Drumless Edition) (Official Audio)", 324],
    ["SObZksdIkyY", "Daft Punk - Beyond (Drumless Edition) (Official Audio)", 291],
    ["Qeyna0Y_VTg", "Daft Punk - Fragments of Time (Drumless Edition) (feat. Todd Edwards) (Official Audio)", 281],
    ["5NV6Rdv1a3I", "Daft Punk - Get Lucky (Official Audio) ft. Pharrell Williams, Nile Rodgers", 249],
    ["I4QaqpUA4hM", "Daft Punk - Giorgio by Moroder (Drumless Edition) (Official Audio)", 547],
    ["6l4BNFLpJTo", "Daft Punk - Doin' it Right (Drumless Edition) (Official Audio) ft. Panda Bear", 253],
    ["17bvM-LgPjE", "Daft Punk - Touch (Drumless Edition) (Official Audio) ft. Paul Williams", 501],
    ["Twp55oTHlxQ", "Daft Punk - Motherboard (Drumless Edition) (Official Audio)", 349],
    ["cuj__JnGWLg", "Daft Punk - Within (Official Audio)", 233],
    ["sBvJUdBeY5s", "Daft Punk - Horizon (Japan CD) (Official Audio)", 264],
    ["DSaOvIaDQSw", "Daft Punk - LYTD (Vocoder Tests) (Official Audio) ft. Pharrell Williams", 131],
    ["imBlPXbAv6E", "Daft Punk - Infinity Repeating (2013 Demo) (feat. Julian Casablancas+The Voidz)", 260],
    ["IuwwuuvnvCs", "Daft Punk - Prime (2012 Unfinished) (Official Audio)", 288],
    ["E5xZf1unC84", "Daft Punk - Horizon Ouverture (Official Audio)", 130],
    ["YiZfLvLU5Jc", "Daft Punk - GLBTM (Studio Outtakes) (Official Audio)", 384],
    ["SBRwWjwyNM0", "Daft Punk - Da Funk (Official Music Video with Audio Commentary by Spike Jonze)", 331],
    ["8l7SY95I4T8", "Daft Punk - Around The World (In The Classroom with Michel Gondry)", 484],
    ["K0HSD_i2DvA", "Daft Punk - Around The World (Official Music Video Remastered)", 242],
    ["DuDX6wNfjqc", "Daft Punk - Epilogue", 478],
    ["XlUutoCywnk", "Daft Punk - Rollin' & Scratchin' (Official Music Video Remastered)", 518],
    ["yuoghR-5-Xs", "Daft Punk - Daftendirekt (Official Audio)", 165],
    ["uURB-vo9rZ4", "Daft Punk - Revolution 909 (Official Music Video Remastered)", 235],
    ["HhZaHf8RP6g", "Daft Punk - Veridis Quo (Official Video)", 407],
    ["Z6_ZNW1DACE", "Daft Punk - Too Long (Official Video)", 600],
    ["FGBhQbmPwH8", "Daft Punk - One More Time (Official Video)", 322],
    ["3yq-NFiEywo", "Daft Punk - Teachers (Official Audio)", 174],
    ["zr28TRk9vCg", "Daft Punk - Oh Yeah (Official Audio)", 122],
    ["L93-7vRfxNs", "Daft Punk - Aerodynamic (Official Video)", 213],
    ["JXWkKO4eplY", "Daft Punk - High Fidelity (Official Audio)", 363],
    ["DBHipNYuAZk", "Daft Punk - Burnin' (Official Music Video Remastered)", 226],
    ["ZW7WfdTuth8", "Daft Punk - Rock'n Roll (Official Audio)", 454],
    ["VubH7FuW6TQ", "Daft Punk - Indo Silver Club (Official Audio)", 275],
    ["dKJfJMMsqX4", "Daft Punk - Face to Face (Official Video)", 239],
    ["FxzBvqY5PP0", "Daft Punk - Digital Love (Official Video)", 265],
    ["WY8hqzYT_uk", "Daft Punk - Alive (Official Audio)", 317],
    ["5AJ8yHebaok", "Daft Punk - Ph\u0153nix (Official Audio)", 298],
    ["HoQN7K6HdRw", "Daft Punk - High Life (Official Video)", 197],
    ["CqZgd6-xQl8", "Daft Punk - Voyager (Official Video)", 226],
    ["6S3ISlvlEbs", "Daft Punk - Crescendolls (Official Video)", 235],
    ["0sa2R-PM0Uk", "Daft Punk - Steam Machine (Official Audio)", 322],
    ["gAjR4_CbPpQ", "Daft Punk - Harder, Better, Faster, Stronger (Official Video)", 223],
    ["sOS9aOIXPEk", "Daft Punk - Something About Us (Official Video)", 229],
    ["d-OGBZSDKBU", "Daft Punk - Emotion (Official Audio)", 418],
    ["bRt5z880CFY", "Daft Punk - Superheroes (Official Video)", 235],
    ["RdVEQbWjaTE", "Daft Punk - The Brainwasher (Official Audio)", 249],
    ["xBTqRd09y3E", "Daft Punk - Nightvision (Official Video)", 112],
    ["QwRlt1XyOg0", "Daft Punk - The Prime Time Of Your Life (Official Music Video Remastered)", 246],
    ["sFZjqVnWBhc", "Daft Punk - Robot Rock (Official Music Video Remastered)", 197],
    ["D8K90hX4PrE", "Daft Punk - Technologic (Official Music Video Remastered)", 176]
  ]
};
// End locked song snapshots.

const songGroupCache = new Map();
let spotifyToken = null;

export default {
  async fetch(request, env) {
    try {
      const url = new URL(request.url);

      if (request.method === "POST" && url.pathname === "/api/jobs") return createJob(request, env);
      if (request.method === "POST" && url.pathname === "/api/convert") return convertPlaylist(request, env);
      if (request.method === "POST" && url.pathname === "/api/game/custom-playlist") return loadCustomGamePlaylist(request, env);
      if (request.method === "GET" && url.pathname === "/api/leaderboard") return getLeaderboard(url.searchParams.get("config"), env);
      if (request.method === "POST" && url.pathname === "/api/leaderboard") return submitLeaderboardScore(request, env);
      if (request.method === "GET" && url.pathname === "/api/multiplayer/rooms") return listActiveGameRooms(env, "", isMultiplayerHostConnected, isMultiplayerRoomJoinable);
      if (request.method === "POST" && url.pathname === "/api/multiplayer/rooms") return createMultiplayerRoom(request, env);
      if (request.method === "GET" && url.pathname === "/api/impostor/rooms") return listActiveGameRooms(env, "impostor", isimpostorHostConnected, isLobbyRoomJoinable);
      if (request.method === "POST" && url.pathname === "/api/impostor/rooms") return createimpostorRoom(request, env);
      if (request.method === "GET" && url.pathname === "/api/resistance/rooms") return listActiveGameRooms(env, "resistance", isResistanceHostConnected, isLobbyRoomJoinable);
      if (request.method === "POST" && url.pathname === "/api/resistance/rooms") return createResistanceRoom(request, env);
      if (request.method === "GET" && url.pathname === "/api/wolf/rooms") return listActiveGameRooms(env, "wolf", isWolfHostConnected, isWolfRoomJoinable);
      if (request.method === "POST" && url.pathname === "/api/wolf/rooms") return createWolfRoomWorker(request, env);
      if (request.method === "GET" && url.pathname === "/api/masterword/rooms") return listActiveGameRooms(env, "masterword", isMasterWordHostConnected, isLobbyRoomJoinable);
      if (request.method === "POST" && url.pathname === "/api/masterword/rooms") return createMasterWordRoom(request, env);
      if (request.method === "GET" && url.pathname === "/api/mind/rooms") return listActiveGameRooms(env, "mind", isMindHostConnected, isMindRoomJoinable);
      if (request.method === "POST" && url.pathname === "/api/mind/rooms") return createMindRoomWorker(request, env);
      if (request.method === "GET" && url.pathname === "/api/word-duel/rooms") return listWordDuelRoomsWorker(env);
      if (request.method === "POST" && url.pathname === "/api/word-duel/rooms") return createWordDuelRoomWorker(request, env);
      if (request.method === "GET" && url.pathname === "/api/emoji-code/rooms") return listEmojiCodeRoomsWorker(env);
      if (request.method === "POST" && url.pathname === "/api/emoji-code/rooms") return createEmojiCodeRoomWorker(request, env);
      if (request.method === "GET" && url.pathname === "/api/numbers/rooms") return listActiveGameRooms(env, "numbers", isNumbersHostConnected, isNumbersRoomJoinable);
      if (request.method === "POST" && url.pathname === "/api/numbers/rooms") return createNumbersRoomWorker(request, env);
      if (request.method === "GET" && url.pathname === "/api/countdown/rooms") return listActiveGameRooms(env, "countdown", isCountdownHostConnected, isCountdownRoomJoinable);
      if (request.method === "POST" && url.pathname === "/api/countdown/rooms") return createCountdownRoomWorker(request, env);
      if (request.method === "GET" && url.pathname === "/api/belowzero/rooms") return listActiveGameRooms(env, "belowzero", isBelowZeroHostConnected, isBelowZeroRoomJoinable);
      if (request.method === "POST" && url.pathname === "/api/belowzero/rooms") return createBelowZeroRoomWorker(request, env);
      if (request.method === "GET" && url.pathname === "/api/scoreboard/rooms") return listScoreboardRooms(env);
      if (request.method === "POST" && url.pathname === "/api/scoreboard/rooms") return createScoreboardRoom(request, env);
      if (request.method === "GET" && ["/api/artists", "/api/song-groups"].includes(url.pathname)) return json(getSongGroups());
      if (request.method === "GET" && url.pathname === "/api/shadow-songs") return json(await getSongGroupPayload("shadow", env));
      if (url.pathname.startsWith("/api/audio/jobs")) return unsupportedAudioDownload();
      if (request.method === "POST" && url.pathname === "/api/audio") return unsupportedAudioDownload();
      if (request.method === "GET" && url.pathname === "/api/audio/download") return unsupportedAudioDownload();

      const jobMatch = url.pathname.match(/^\/api\/jobs\/([^/]+)$/);
      if (request.method === "GET" && jobMatch) return json(getPublicJob(jobMatch[1]));

      const groupSongsMatch = url.pathname.match(/^\/api\/song-groups\/([^/]+)\/songs$/);
      if (request.method === "GET" && groupSongsMatch) return json(await getSongGroupPayload(groupSongsMatch[1], env));

      const artistSongsMatch = url.pathname.match(/^\/api\/artists\/([^/]+)\/songs$/);
      if (request.method === "GET" && artistSongsMatch) return json(await getSongGroupPayload(artistSongsMatch[1], env));

      const multiplayerRoomMatch = url.pathname.match(/^\/api\/multiplayer\/rooms\/([^/]+)$/);
      if (request.method === "GET" && multiplayerRoomMatch) return getMultiplayerRoom(multiplayerRoomMatch[1], request, env);
      const multiplayerJoinMatch = url.pathname.match(/^\/api\/multiplayer\/rooms\/([^/]+)\/join$/);
      if (request.method === "POST" && multiplayerJoinMatch) return joinMultiplayerRoom(request, multiplayerJoinMatch[1], env);
      const multiplayerScoreMatch = url.pathname.match(/^\/api\/multiplayer\/rooms\/([^/]+)\/score$/);
      if (request.method === "POST" && multiplayerScoreMatch) return updateMultiplayerScore(request, multiplayerScoreMatch[1], env);
      const multiplayerReadyMatch = url.pathname.match(/^\/api\/multiplayer\/rooms\/([^/]+)\/ready$/);
      if (request.method === "POST" && multiplayerReadyMatch) return readyMultiplayerPlayer(request, multiplayerReadyMatch[1], env);
      const multiplayerKickMatch = url.pathname.match(/^\/api\/multiplayer\/rooms\/([^/]+)\/kick$/);
      if (request.method === "POST" && multiplayerKickMatch) return kickMultiplayerPlayer(request, multiplayerKickMatch[1], env);
      const multiplayerLeaveMatch = url.pathname.match(/^\/api\/multiplayer\/rooms\/([^/]+)\/leave$/);
      if (request.method === "POST" && multiplayerLeaveMatch) return leaveMultiplayerRoom(request, multiplayerLeaveMatch[1], env);

      const impostorRoomMatch = url.pathname.match(/^\/api\/impostor\/rooms\/([^/]+)$/);
      if (request.method === "GET" && impostorRoomMatch) return getimpostorRoom(impostorRoomMatch[1], request, env);
      const impostorJoinMatch = url.pathname.match(/^\/api\/impostor\/rooms\/([^/]+)\/join$/);
      if (request.method === "POST" && impostorJoinMatch) return joinimpostorRoom(request, impostorJoinMatch[1], env);
      const impostorStartMatch = url.pathname.match(/^\/api\/impostor\/rooms\/([^/]+)\/(?:impostor|start)$/);
      if (request.method === "POST" && impostorStartMatch) return startimpostorGame(request, impostorStartMatch[1], env);
      const impostorRestartMatch = url.pathname.match(/^\/api\/impostor\/rooms\/([^/]+)\/restart$/);
      if (request.method === "POST" && impostorRestartMatch) return restartimpostorGame(request, impostorRestartMatch[1], env);
      const impostorKickMatch = url.pathname.match(/^\/api\/impostor\/rooms\/([^/]+)\/kick$/);
      if (request.method === "POST" && impostorKickMatch) return kickimpostorPlayer(request, impostorKickMatch[1], env);
      const impostorVoteMatch = url.pathname.match(/^\/api\/impostor\/rooms\/([^/]+)\/vote$/);
      if (request.method === "POST" && impostorVoteMatch) return voteimpostorPlayer(request, impostorVoteMatch[1], env);
      const impostorAdvanceMatch = url.pathname.match(/^\/api\/impostor\/rooms\/([^/]+)\/advance$/);
      if (request.method === "POST" && impostorAdvanceMatch) return advanceimpostorRound(request, impostorAdvanceMatch[1], env);
      const impostorGuessMatch = url.pathname.match(/^\/api\/impostor\/rooms\/([^/]+)\/guess$/);
      if (request.method === "POST" && impostorGuessMatch) return guessimpostorWord(request, impostorGuessMatch[1], env);
      const impostorLeaveMatch = url.pathname.match(/^\/api\/impostor\/rooms\/([^/]+)\/leave$/);
      if (request.method === "POST" && impostorLeaveMatch) return leaveimpostorRoom(request, impostorLeaveMatch[1], env);

      const resistanceRoomMatch = url.pathname.match(/^\/api\/resistance\/rooms\/([^/]+)$/);
      if (request.method === "GET" && resistanceRoomMatch) return getResistanceRoom(resistanceRoomMatch[1], request, env);
      const resistanceJoinMatch = url.pathname.match(/^\/api\/resistance\/rooms\/([^/]+)\/join$/);
      if (request.method === "POST" && resistanceJoinMatch) return joinResistanceRoom(request, resistanceJoinMatch[1], env);
      const resistanceStartMatch = url.pathname.match(/^\/api\/resistance\/rooms\/([^/]+)\/start$/);
      if (request.method === "POST" && resistanceStartMatch) return startResistanceGame(request, resistanceStartMatch[1], env);
      const resistanceKickMatch = url.pathname.match(/^\/api\/resistance\/rooms\/([^/]+)\/kick$/);
      if (request.method === "POST" && resistanceKickMatch) return kickResistancePlayer(request, resistanceKickMatch[1], env);
      const resistanceTeamMatch = url.pathname.match(/^\/api\/resistance\/rooms\/([^/]+)\/team$/);
      if (request.method === "POST" && resistanceTeamMatch) return proposeResistanceTeam(request, resistanceTeamMatch[1], env);
      const resistanceTeamVoteMatch = url.pathname.match(/^\/api\/resistance\/rooms\/([^/]+)\/team-vote$/);
      if (request.method === "POST" && resistanceTeamVoteMatch) return voteResistanceTeam(request, resistanceTeamVoteMatch[1], env);
      const resistanceMissionVoteMatch = url.pathname.match(/^\/api\/resistance\/rooms\/([^/]+)\/mission-vote$/);
      if (request.method === "POST" && resistanceMissionVoteMatch) return voteResistanceMission(request, resistanceMissionVoteMatch[1], env);
      const resistanceRestartMatch = url.pathname.match(/^\/api\/resistance\/rooms\/([^/]+)\/restart$/);
      if (request.method === "POST" && resistanceRestartMatch) return restartResistanceGame(request, resistanceRestartMatch[1], env);
      const resistanceLeaveMatch = url.pathname.match(/^\/api\/resistance\/rooms\/([^/]+)\/leave$/);
      if (request.method === "POST" && resistanceLeaveMatch) return leaveResistanceRoom(request, resistanceLeaveMatch[1], env);

      const wolfRoomMatch = url.pathname.match(/^\/api\/wolf\/rooms\/([^/]+)$/);
      if (request.method === "GET" && wolfRoomMatch) return getWolfRoomWorker(wolfRoomMatch[1], request, env);
      const wolfActionMatch = url.pathname.match(/^\/api\/wolf\/rooms\/([^/]+)\/(join|start|start-sequence|action|vote|kick|restart|skip-phase|test-skip|narration-complete|leave)$/);
      if (request.method === "POST" && wolfActionMatch) return handleWolfRoomActionWorker(request, wolfActionMatch[1], wolfActionMatch[2], env);

      const masterWordRoomMatch = url.pathname.match(/^\/api\/masterword\/rooms\/([^/]+)$/);
      if (request.method === "GET" && masterWordRoomMatch) return getMasterWordRoom(masterWordRoomMatch[1], request, env);
      const masterWordJoinMatch = url.pathname.match(/^\/api\/masterword\/rooms\/([^/]+)\/join$/);
      if (request.method === "POST" && masterWordJoinMatch) return joinMasterWordRoom(request, masterWordJoinMatch[1], env);
      const masterWordStartMatch = url.pathname.match(/^\/api\/masterword\/rooms\/([^/]+)\/start$/);
      if (request.method === "POST" && masterWordStartMatch) return startMasterWordGame(request, masterWordStartMatch[1], env);
      const masterWordRestartMatch = url.pathname.match(/^\/api\/masterword\/rooms\/([^/]+)\/restart$/);
      if (request.method === "POST" && masterWordRestartMatch) return restartMasterWordGame(request, masterWordRestartMatch[1], env);
      const masterWordKickMatch = url.pathname.match(/^\/api\/masterword\/rooms\/([^/]+)\/kick$/);
      if (request.method === "POST" && masterWordKickMatch) return kickMasterWordPlayer(request, masterWordKickMatch[1], env);
      const masterWordClueMatch = url.pathname.match(/^\/api\/masterword\/rooms\/([^/]+)\/clue$/);
      if (request.method === "POST" && masterWordClueMatch) return submitMasterWordClue(request, masterWordClueMatch[1], env);
      const masterWordGuessMatch = url.pathname.match(/^\/api\/masterword\/rooms\/([^/]+)\/guess$/);
      if (request.method === "POST" && masterWordGuessMatch) return guessMasterWord(request, masterWordGuessMatch[1], env);
      const masterWordSkipMatch = url.pathname.match(/^\/api\/masterword\/rooms\/([^/]+)\/skip$/);
      if (request.method === "POST" && masterWordSkipMatch) return skipMasterWord(request, masterWordSkipMatch[1], env);
      const masterWordLeaveMatch = url.pathname.match(/^\/api\/masterword\/rooms\/([^/]+)\/leave$/);
      if (request.method === "POST" && masterWordLeaveMatch) return leaveMasterWordRoom(request, masterWordLeaveMatch[1], env);

      const mindRoomMatch = url.pathname.match(/^\/api\/mind\/rooms\/([^/]+)$/);
      if (request.method === "GET" && mindRoomMatch) return getMindRoomWorker(mindRoomMatch[1], request, env);
      const mindActionMatch = url.pathname.match(/^\/api\/mind\/rooms\/([^/]+)\/(join|start|ready|next-level|play|pause|star-propose|star-vote|kick|restart|leave)$/);
      if (request.method === "POST" && mindActionMatch) return handleMindRoomActionWorker(request, mindActionMatch[1], mindActionMatch[2], env);
      const numbersRoomMatch = url.pathname.match(/^\/api\/numbers\/rooms\/([^/]+)$/);
      if (request.method === "GET" && numbersRoomMatch) return getNumbersRoomWorker(numbersRoomMatch[1], request, env);
      const numbersActionMatch = url.pathname.match(/^\/api\/numbers\/rooms\/([^/]+)\/(join|deal|leave)$/);
      if (request.method === "POST" && numbersActionMatch) return handleNumbersRoomActionWorker(request, numbersActionMatch[1], numbersActionMatch[2], env);
      const countdownRoomMatch = url.pathname.match(/^\/api\/countdown\/rooms\/([^/]+)$/);
      if (request.method === "GET" && countdownRoomMatch) return getCountdownRoomWorker(countdownRoomMatch[1], request, env);
      const countdownActionMatch = url.pathname.match(/^\/api\/countdown\/rooms\/([^/]+)\/(join|start|next|vote|hostages|share-request|share-respond|gamble|kick|restart|leave)$/);
      if (request.method === "POST" && countdownActionMatch) return handleCountdownRoomActionWorker(request, countdownActionMatch[1], countdownActionMatch[2], env);
      const belowZeroRoomMatch = url.pathname.match(/^\/api\/belowzero\/rooms\/([^/]+)$/);
      if (request.method === "GET" && belowZeroRoomMatch) return getBelowZeroRoomWorker(belowZeroRoomMatch[1], request, env);
      const belowZeroActionMatch = url.pathname.match(/^\/api\/belowzero\/rooms\/([^/]+)\/(join|limit|start|reveal|draw|place|discard|next-round|skip|kick|restart|leave)$/);
      if (request.method === "POST" && belowZeroActionMatch) return handleBelowZeroRoomActionWorker(request, belowZeroActionMatch[1], belowZeroActionMatch[2], env);
      const wordDuelRoomMatch = url.pathname.match(/^\/api\/word-duel\/rooms\/([^/]+)$/);
      if (request.method === "GET" && wordDuelRoomMatch) return getWordDuelRoomWorker(wordDuelRoomMatch[1], request, env);
      const wordDuelActionMatch = url.pathname.match(/^\/api\/word-duel\/rooms\/([^/]+)\/(join|start|proposal|guess|advance|restart|kick|leave)$/);
      if (request.method === "POST" && wordDuelActionMatch) return handleWordDuelActionWorker(request, wordDuelActionMatch[1], wordDuelActionMatch[2], env);

      const emojiCodeRoomMatch = url.pathname.match(/^\/api\/emoji-code\/rooms\/([^/]+)$/);
      if (request.method === "GET" && emojiCodeRoomMatch) return getEmojiCodeRoomWorker(emojiCodeRoomMatch[1], request, env);
      const emojiCodeMoviesMatch = url.pathname.match(/^\/api\/emoji-code\/rooms\/([^/]+)\/movies$/);
      if (request.method === "GET" && emojiCodeMoviesMatch) return searchEmojiCodeMoviesWorker(emojiCodeMoviesMatch[1], request, env);
      const emojiCodeActionMatch = url.pathname.match(/^\/api\/emoji-code\/rooms\/([^/]+)\/(join|start|title|reroll-movie|code|guess|advance|restart|kick|leave)$/);
      if (request.method === "POST" && emojiCodeActionMatch) return handleEmojiCodeActionWorker(request, emojiCodeActionMatch[1], emojiCodeActionMatch[2], env);

      const scoreboardRoomMatch = url.pathname.match(/^\/api\/scoreboard\/rooms\/([^/]+)$/);
      if (request.method === "GET" && scoreboardRoomMatch) return getScoreboardRoom(scoreboardRoomMatch[1], request, env);
      const scoreboardActionMatch = url.pathname.match(/^\/api\/scoreboard\/rooms\/([^/]+)\/(join|players|cell|player-cell|player-role|round-meta|player|kick|round|delete-round|round-score|current-round|sort-order|reset|finish|finish-all|new-game|log|leave)$/);
      if (request.method === "POST" && scoreboardActionMatch) return handleScoreboardAction(request, scoreboardActionMatch[1], scoreboardActionMatch[2], env);

      const eventsMatch = url.pathname.match(/^\/api\/jobs\/([^/]+)\/events$/);
      if (request.method === "GET" && eventsMatch) return jobEvent(eventsMatch[1]);

      const downloadMatch = url.pathname.match(/^\/api\/jobs\/([^/]+)\/download$/);
      if (request.method === "GET" && downloadMatch) return downloadCsv(downloadMatch[1]);

      return env.ASSETS.fetch(request);
    } catch (error) {
      return json({ error: friendlyError(error) }, 500);
    }
  }
};

function unsupportedAudioDownload() {
  return json({
    error: "Audio downloads are only available in the local Node server because Cloudflare Workers cannot run yt-dlp or FFmpeg."
  }, 501);
}

async function createJob(request, env) {
  const body = await request.json().catch(() => ({}));
  const rawInput = String(body.input || "").trim();
  const urls = rawInput.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (!urls.length) return json({ error: "Add at least one URL" }, 400);

  const job = {
    id: crypto.randomUUID(),
    status: "running",
    progress: 2,
    message: "Processing sources",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    items: urls.map(createItem),
    rows: [],
    csv: "",
    artifact: null,
    errors: []
  };

  for (const item of job.items) {
    try {
      await processItem(job, item, env);
    } catch (error) {
      item.status = "failed";
      item.progress = 100;
      item.message = error.message || "Failed";
      job.errors.push({ url: item.url, message: item.message });
    }
  }

  job.rows = job.items.flatMap((item) => item.rows);
  job.csv = toCsv(job.rows);
  const warning = job.items.find((item) => item.warning)?.warning;
  job.status = job.rows.length ? (job.errors.length || warning ? "partial" : "complete") : "failed";
  job.message = warning || (job.rows.length ? `Ready: ${job.rows.length} rows` : "No rows generated");
  job.progress = 100;
  job.updatedAt = new Date().toISOString();
  if (job.rows.length) job.artifact = { name: "youtube-links.csv", type: "text/csv; charset=utf-8", url: `/api/jobs/${job.id}/download` };
  jobs.set(job.id, job);

  return json(getPublicJob(job.id), 201);
}

function createItem(url, index) {
  const parsed = classifyUrl(url);
  return {
    id: crypto.randomUUID(),
    index,
    url,
    query: parsed.query || "",
    type: parsed.type,
    status: "queued",
    progress: 0,
    message: "Queued",
    rows: []
  };
}

function classifyUrl(value) {
  const text = String(value || "").trim();

  try {
    const url = new URL(text);
    if (!["http:", "https:"].includes(url.protocol)) throw new Error("Not web URL");
    const host = url.hostname.replace(/^www\./, "");
    const isYoutube = ["youtube.com", "youtu.be", "music.youtube.com", "m.youtube.com"].includes(host);
    const isSpotify = host === "open.spotify.com";

    if (isYoutube && url.searchParams.has("list")) return { type: "youtube-playlist" };
    if (isYoutube && getYouTubeVideoId(url)) return { type: "youtube-video" };
    if (isSpotify && url.pathname.includes("/playlist/")) return { type: "spotify-playlist" };
    if (isSpotify && url.pathname.includes("/track/")) return { type: "spotify-track" };
    return { type: "unsupported" };
  } catch {
    if (/^album\s*:/i.test(text)) return { type: "youtube-album-query", query: text.replace(/^album\s*:/i, "").trim() };
    if (/^song\s*:/i.test(text)) return { type: "youtube-song-query", query: text.replace(/^song\s*:/i, "").trim() };
    return text ? { type: "youtube-song-query", query: text } : { type: "invalid" };
  }
}

async function processItem(job, item, env) {
  item.status = "running";
  item.progress = 5;
  item.message = "Reading source";

  if (item.type === "youtube-video") {
    item.rows = [await readYouTubeVideo(item.url, env)];
    return completeItem(item);
  }

  if (item.type === "youtube-playlist") {
    item.rows = await readYouTubePlaylist(item.url, () => {}, env);
    return completeItem(item);
  }

  if (item.type === "spotify-track") {
    const track = await readSpotifyTrack(item.url, env);
    item.rows = [await searchYouTubeRow(track, env)];
    return completeItem(item);
  }

  if (item.type === "spotify-playlist") {
    const tracks = await readSpotifyPlaylist(item.url, () => {}, env);
    if (tracks.sourceWarning) item.warning = tracks.sourceWarning;
    item.rows = [];
    for (const track of tracks) item.rows.push(await searchYouTubeRow(track, env));
    return completeItem(item, item.warning);
  }

  if (item.type === "youtube-song-query") {
    if (!item.query) throw new Error("Missing search query");
    item.rows = [await searchYouTubeRow({ title: item.query, artist: "" }, env)];
    return completeItem(item);
  }

  if (item.type === "youtube-album-query") {
    if (!item.query) throw new Error("Missing album query");
    item.rows = await searchYouTubeAlbum(item.query, () => {}, env);
    return completeItem(item);
  }

  throw new Error("Unsupported URL");
}

function completeItem(item, message = "") {
  item.status = "complete";
  item.progress = 100;
  item.message = message || `Added ${item.rows.length} ${item.rows.length === 1 ? "row" : "rows"}`;
}

function getSongGroups() {
  return {
    groups: SONG_GROUPS.map((group) => {
      const songCount = group.songCount || getLockedSnapshotSongs(group).length || group.fallbackSongs.length;
      return {
        id: group.id,
        name: group.name,
        handle: group.handle || "",
        channelId: group.channelId || "",
        playlistId: group.playlistId || "",
        image: group.image,
        songCount,
        fallbackCount: songCount,
        url: getArtistUrl(group)
      };
    })
  };
}

async function getSongGroupPayload(groupId, env = {}) {
  const group = SONG_GROUPS.find((item) => item.id === groupId);
  if (!group) return { error: "Unknown artist" };

  const lockedSongs = getLockedSnapshotSongs(group);
  if (lockedSongs.length) return cacheSongGroup(group, lockedSongs, "locked-snapshot", 24 * 60 * 60 * 1000);

  const cached = songGroupCache.get(group.id);
  if (cached && cached.expiresAt > Date.now()) return cached.payload;

  try {
    const videos = group.channelId && env.YOUTUBE_API_KEY
      ? await readYouTubePlaylistApi(uploadsPlaylistId(group.channelId), () => {}, env)
      : [];
    const songs = uniqueSongs(videos.map((video) => songFromVideo(video.videoId, video.title, group.name, "", video.thumbnail, video.durationSeconds)));
    if (songs.length) return cacheSongGroup(group, songs, "youtube-api", 30 * 60 * 1000);
  } catch {
    // Static fallback below keeps deployed worker playable.
  }

  try {
    const result = group.playlistId ? await readArtistPlaylist(group, env) : await readChannelVideosPage(group);
    if (result.songs.length) return cacheSongGroup(group, result.songs, "youtube-videos-page", 15 * 60 * 1000);
  } catch {
    // Static fallback below keeps deployed worker playable.
  }

  return cacheSongGroup(group, group.fallbackSongs, "fallback", 5 * 60 * 1000);
}

async function getLeaderboard(configKey, env) {
  const key = normalizeLeaderboardConfigKey(configKey);
  if (!key) return json({ error: "Invalid leaderboard configuration" }, 400);
  if (!env.LEADERBOARD_DB) return json({ error: "Leaderboard storage is not configured" }, 503);
  const result = await env.LEADERBOARD_DB.prepare(
    `SELECT playerName, score, createdAt FROM (
      SELECT player_name AS playerName, score, created_at AS createdAt,
        ROW_NUMBER() OVER (
          PARTITION BY lower(trim(player_name))
          ORDER BY score DESC, created_at ASC
        ) AS playerRank
      FROM leaderboard_scores
      WHERE config_key = ?
    )
    WHERE playerRank = 1
    ORDER BY score DESC, createdAt ASC
    LIMIT 10`
  ).bind(key).all();
  return json({ configKey: key, entries: rankLeaderboard(result.results || []) });
}

async function submitLeaderboardScore(request, env) {
  if (!env.LEADERBOARD_DB) return json({ error: "Leaderboard storage is not configured" }, 503);
  const entry = normalizeLeaderboardEntry(await request.json().catch(() => ({})));
  if (!entry) return json({ error: "Invalid leaderboard score" }, 400);
  await env.LEADERBOARD_DB.prepare(
    "INSERT OR IGNORE INTO leaderboard_scores (run_id, config_key, player_name, score, created_at) VALUES (?, ?, ?, ?, ?)"
  ).bind(entry.runId, entry.configKey, entry.playerName, entry.score, entry.createdAt).run();
  return getLeaderboard(entry.configKey, env);
}

function normalizeLeaderboardEntry(value) {
  const configKey = normalizeLeaderboardConfigKey(value?.configKey);
  const playerName = String(value?.playerName || "").trim().replace(/\s+/g, " ").slice(0, 24);
  const runId = String(value?.runId || "").trim().slice(0, 80);
  const score = Number(value?.score);
  if (!configKey || !playerName || !runId || !Number.isInteger(score) || score < 0 || score > 1000) return null;
  return { configKey, playerName, runId, score, createdAt: new Date().toISOString() };
}

function normalizeLeaderboardConfigKey(value) {
  const key = String(value || "").trim().slice(0, 160);
  return /^[a-z0-9_-]+:[a-z0-9_-]+:[a-z0-9_-]+:[a-z0-9_-]+:\d+$/.test(key) ? key : "";
}

function rankLeaderboard(entries) {
  const seenPlayers = new Set();
  return entries.filter((entry) => {
    const playerKey = String(entry.playerName || "").trim().toLocaleLowerCase();
    if (!playerKey || seenPlayers.has(playerKey)) return false;
    seenPlayers.add(playerKey);
    return true;
  }).slice(0, 10).map((entry, index) => ({
    rank: index + 1,
    playerName: entry.playerName,
    score: entry.score,
    createdAt: entry.createdAt
  }));
}

async function createMultiplayerRoom(request, env) {
  if (!env.LEADERBOARD_DB) return json({ error: "Multiplayer storage is not configured" }, 503);
  const room = normalizeNewMultiplayerRoom(await request.json().catch(() => ({})));
  if (!room) return json({ error: "Invalid room or player details" }, 400);
  const existing = await loadMultiplayerRoom(room.key, env);
  if (existing && existing.status !== "finished" && isMultiplayerHostConnected(existing)) {
    return json({ error: "Room name is already in use" }, 409);
  }
  if (existing) await env.LEADERBOARD_DB.prepare("DELETE FROM multiplayer_rooms WHERE room_key = ?").bind(room.key).run();
  await saveMultiplayerRoom(room, env, true);
  return json(multiplayerRoomResponse(room, room.players[0]), 201);
}

async function joinMultiplayerRoom(request, roomName, env) {
  const room = await loadMultiplayerRoom(normalizeRoomKey(roomName), env);
  if (!room) return json({ error: "Room not found" }, 404);
  const identity = normalizeMultiplayerIdentity(await request.json().catch(() => ({})));
  if (!identity) return json({ error: "Invalid player details" }, 400);
  const existingPlayer = room.players.find((player) => player.name.toLocaleLowerCase() === identity.name.toLocaleLowerCase());
  if (existingPlayer) {
    if (existingPlayer.isTestPlayer) return json({ error: "Cannot join as a test bot" }, 409);
    existingPlayer.token = crypto.randomUUID() + crypto.randomUUID();
    existingPlayer.emoji = identity.emoji;
    existingPlayer.lastSeen = Date.now();
    room.updatedAt = Date.now();
    await saveMultiplayerRoom(room, env);
    return json(multiplayerRoomResponse(room, existingPlayer), 200);
  }
  if (room.testMode) return json({ error: "Test rooms do not accept other players" }, 409);
  if (room.status === "finished") return json({ error: "Room has finished" }, 409);
  if (room.roundIndex > 0) return json({ error: "Room has already started" }, 409);
  if (room.players.length >= 12) return json({ error: "Room is full" }, 409);
  const player = createMultiplayerPlayer(identity);
  room.players.push(player);
  room.updatedAt = Date.now();
  await saveMultiplayerRoom(room, env);
  if (!room.players.some((item) => item.id === player.id)) return json({ error: "Room has already started" }, 409);
  return json(multiplayerRoomResponse(room, player), 201);
}

async function getMultiplayerRoom(roomName, request, env) {
  const room = await loadMultiplayerRoom(normalizeRoomKey(roomName), env);
  if (!room) return json({ error: "Room not found" }, 404);
  const url = new URL(request.url);
  touchMultiplayerRoom(room, url.searchParams.get("playerId"), url.searchParams.get("token"));
  await saveMultiplayerRoom(room, env);
  return json(multiplayerRoomResponse(room));
}

async function updateMultiplayerScore(request, roomName, env) {
  const room = await loadMultiplayerRoom(normalizeRoomKey(roomName), env);
  if (!room) return json({ error: "Room not found" }, 404);
  const body = await request.json().catch(() => ({}));
  const player = authenticateMultiplayerPlayer(room, body);
  const score = Number(body.score);
  if (!player || !Number.isInteger(score) || score < 0 || score > 1000) return json({ error: "Invalid multiplayer score" }, 400);
  player.baseScore = Math.max(Number(player.baseScore ?? Math.max(0, Number(player.score || 0) - Number(player.bonusScore || 0))), score);
  room.firstSolverByRound = room.firstSolverByRound || {};
  const submittedRound = Number(body.roundIndex);
  if (Boolean(body.solved) && submittedRound === room.roundIndex && !room.firstSolverByRound[submittedRound]) {
    room.firstSolverByRound[submittedRound] = player.id;
  }
  if (room.testMode && player.id === getMultiplayerHostId(room) && submittedRound === room.roundIndex) {
    completeMultiplayerTestBots(room, submittedRound, Boolean(body.finished));
  }
  recalculateMultiplayerBonuses(room);
  player.finished = Boolean(body.finished);
  if (Number(body.roundIndex) === room.roundIndex) player.completedRound = Math.max(Number(player.completedRound ?? -1), room.roundIndex);
  player.lastSeen = Date.now();
  syncMultiplayerRoundState(room);
  room.updatedAt = Date.now();
  await saveMultiplayerRoom(room, env);
  return json(multiplayerRoomResponse(room));
}

async function readyMultiplayerPlayer(request, roomName, env) {
  const room = await loadMultiplayerRoom(normalizeRoomKey(roomName), env);
  if (!room) return json({ error: "Room not found" }, 404);
  const body = await request.json().catch(() => ({}));
  const player = authenticateMultiplayerPlayer(room, body);
  if (!player || Number(body.roundIndex) !== room.roundIndex) return json({ error: "Invalid ready state" }, 400);
  player.readyRound = room.roundIndex;
  player.lastSeen = Date.now();
  syncMultiplayerRoundState(room);
  room.updatedAt = Date.now();
  await saveMultiplayerRoom(room, env);
  return json(multiplayerRoomResponse(room));
}

async function kickMultiplayerPlayer(request, roomName, env) {
  const room = await loadMultiplayerRoom(normalizeRoomKey(roomName), env);
  if (!room) return json({ error: "Room not found" }, 404);
  const body = await request.json().catch(() => ({}));
  const player = authenticateMultiplayerPlayer(room, body);
  const hostId = getMultiplayerHostId(room);
  if (!player || player.id !== hostId) return json({ error: "Only room creator can kick players" }, 403);
  if (Number(room.roundIndex || 0) > 0) return json({ error: "Players can only be kicked before the game starts" }, 409);
  const targetId = String(body.targetPlayerId || "");
  if (!targetId || targetId === hostId) return json({ error: "Invalid player to kick" }, 400);
  if (room.players.find((item) => item.id === targetId)?.isTestPlayer) return json({ error: "Test bots cannot be kicked" }, 409);
  const before = room.players.length;
  room.players = room.players.filter((item) => item.id !== targetId);
  if (room.players.length === before) return json({ error: "Player not found" }, 404);
  room._removedPlayerIds = [targetId];
  room.updatedAt = Date.now();
  await saveMultiplayerRoom(room, env);
  return json(multiplayerRoomResponse(room));
}

async function leaveMultiplayerRoom(request, roomName, env) {
  const key = normalizeRoomKey(roomName);
  const room = await loadMultiplayerRoom(key, env);
  if (!room) return json({ ok: true });
  const body = await request.json().catch(() => ({}));
  const player = authenticateMultiplayerPlayer(room, body);
  if (!player || player.id !== getMultiplayerHostId(room)) return json({ error: "Only room creator can close room" }, 403);
  await env.LEADERBOARD_DB.prepare("DELETE FROM multiplayer_rooms WHERE room_key = ?").bind(key).run();
  return json({ ok: true });
}

async function loadMultiplayerRoom(key, env) {
  if (!key || !env.LEADERBOARD_DB) return null;
  const row = await env.LEADERBOARD_DB.prepare("SELECT state_json AS stateJson, updated_at AS updatedAt FROM multiplayer_rooms WHERE room_key = ?").bind(key).first();
  return row?.stateJson ? { ...JSON.parse(row.stateJson), _version: row.updatedAt } : null;
}

async function saveMultiplayerRoom(room, env, create = false) {
  if (create) {
    const version = `${Date.now()}-${crypto.randomUUID()}`;
    await env.LEADERBOARD_DB.prepare("INSERT INTO multiplayer_rooms (room_key, state_json, updated_at) VALUES (?, ?, ?)")
      .bind(room.key, multiplayerRoomJson(room), version).run();
    room._version = version;
    return;
  }

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const version = `${Date.now()}-${crypto.randomUUID()}`;
    const result = await env.LEADERBOARD_DB.prepare(
      "UPDATE multiplayer_rooms SET state_json = ?, updated_at = ? WHERE room_key = ? AND updated_at = ?"
    ).bind(multiplayerRoomJson(room), version, room.key, room._version || "").run();
    if (result.meta?.changes) {
      room._version = version;
      delete room._removedPlayerIds;
      return;
    }
    const latest = await loadMultiplayerRoom(room.key, env);
    if (!latest) throw new Error("Room not found");
    Object.assign(room, mergeMultiplayerRooms(latest, room));
  }
  throw new Error("Room update conflict");
}

function multiplayerRoomJson(room) {
  const stored = { ...room };
  delete stored._version;
  delete stored._removedPlayerIds;
  return JSON.stringify(stored);
}

function mergeMultiplayerRooms(latest, incoming) {
  const removedIds = new Set(incoming._removedPlayerIds || []);
  const roundIndex = Math.max(Number(latest.roundIndex || 0), Number(incoming.roundIndex || 0));
  const advanceDeadlines = [latest.roundAdvanceAt, incoming.roundAdvanceAt].map(Number).filter((value) => value > 0);
  const players = new Map(latest.players.map((player) => [player.id, player]));
  for (const player of incoming.players) {
    const current = players.get(player.id);
    if (!current) {
      if (Number(latest.roundIndex || 0) > 0) continue;
      players.set(player.id, player);
      continue;
    }
    players.set(player.id, {
      ...current,
      ...player,
      score: Math.max(Number(current.score || 0), Number(player.score || 0)),
      baseScore: Math.max(Number(current.baseScore || 0), Number(player.baseScore || 0)),
      finished: Boolean(current.finished || player.finished),
      lastSeen: Math.max(Number(current.lastSeen || 0), Number(player.lastSeen || 0)),
      completedRound: Math.max(Number(current.completedRound ?? -1), Number(player.completedRound ?? -1)),
      readyRound: roundIndex > latest.roundIndex || roundIndex > incoming.roundIndex
        ? -1
        : (current.readyRound === roundIndex || player.readyRound === roundIndex ? roundIndex : -1)
    });
  }
  const mergedPlayers = [...players.values()].filter((player) => !removedIds.has(player.id));
  const merged = {
    ...latest,
    ...incoming,
    _version: latest._version,
    roundIndex,
    firstSolverByRound: { ...(incoming.firstSolverByRound || {}), ...(latest.firstSolverByRound || {}) },
    roundAdvanceAt: Number(latest.roundIndex || 0) === roundIndex && Number(incoming.roundIndex || 0) === roundIndex && advanceDeadlines.length
      ? Math.min(...advanceDeadlines)
      : 0,
    players: mergedPlayers,
    updatedAt: Math.max(Number(latest.updatedAt || 0), Number(incoming.updatedAt || 0))
  };
  recalculateMultiplayerBonuses(merged);
  syncMultiplayerRoundState(merged);
  merged._removedPlayerIds = incoming._removedPlayerIds;
  return merged;
}

function normalizeNewMultiplayerRoom(value) {
  const key = normalizeRoomKey(value?.roomName);
  const roomName = String(value?.roomName || "").trim().replace(/\s+/g, " ").slice(0, 10);
  const identity = normalizeMultiplayerIdentity(value);
  const config = value?.config || {};
  const groupId = String(config.groupId || "").trim().slice(0, 40);
  const mode = ["daily", "ten"].includes(config.mode) ? config.mode : "";
  const clipStart = ["intro", "random"].includes(config.clipStart) ? config.clipStart : "";
  const difficulty = ["normal", "pro"].includes(config.difficulty) ? config.difficulty : "";
  const validGroup = groupId === "all" || SONG_GROUPS.some((group) => group.id === groupId);
  if (!key || !roomName || !identity || !validGroup || !mode || !clipStart || !difficulty) return null;
  const host = createMultiplayerPlayer(identity);
  const testMode = Boolean(value?.testMode);
  const testBotCount = testMode ? Math.max(1, Math.min(11, Math.floor(Number(value?.testBotCount) || 3))) : 0;
  const bots = MULTIPLAYER_TEST_IDENTITIES.slice(0, testBotCount).map((bot) => createMultiplayerPlayer({ ...bot, isTestPlayer: true }));
  return { key, roomName, config: { groupId, mode, clipStart, difficulty }, seed: crypto.randomUUID(), roundIndex: 0, roundAdvanceAt: 0, firstSolverByRound: {}, status: "playing", hostId: host.id, testMode, testBotCount, players: [host, ...bots], createdAt: Date.now(), updatedAt: Date.now() };
}

function normalizeMultiplayerIdentity(value) {
  const name = String(value?.playerName || "").trim().replace(/\s+/g, " ").slice(0, 10);
  const emoji = Array.from(String(value?.emoji || "").trim())[0] || "";
  return name && emoji ? { name, emoji } : null;
}

function createMultiplayerPlayer(identity) {
  return { id: crypto.randomUUID(), token: crypto.randomUUID() + crypto.randomUUID(), ...identity, isTestPlayer: Boolean(identity.isTestPlayer), score: 0, baseScore: 0, bonusScore: 0, readyRound: -1, completedRound: -1, finished: false, lastSeen: Date.now() };
}

function completeMultiplayerTestBots(room, roundIndex, finished) {
  const pointOptions = [0, 20, 40, 60, 80, 100];
  room.players.filter((item) => item.isTestPlayer).forEach((bot, index) => {
    if (Number(bot.completedRound ?? -1) >= roundIndex) return;
    const points = pointOptions[(roundIndex + index * 2 + 1) % pointOptions.length];
    bot.baseScore = Math.max(0, Number(bot.baseScore || 0)) + points;
    bot.completedRound = roundIndex;
    bot.finished = finished;
    bot.lastSeen = Date.now();
    if (points > 0 && !room.firstSolverByRound?.[roundIndex]) room.firstSolverByRound[roundIndex] = bot.id;
  });
}

function recalculateMultiplayerBonuses(room) {
  const bonuses = new Map();
  Object.values(room.firstSolverByRound || {}).forEach((playerId) => bonuses.set(playerId, (bonuses.get(playerId) || 0) + 20));
  room.players.forEach((item) => {
    item.bonusScore = bonuses.get(item.id) || 0;
    item.baseScore = Math.max(0, Number(item.baseScore ?? Math.max(0, Number(item.score || 0) - item.bonusScore)));
    item.score = item.baseScore + item.bonusScore;
  });
}

function authenticateMultiplayerPlayer(room, value) {
  return room.players.find((player) => player.id === value?.playerId && player.token === value?.token);
}

function normalizeRoomKey(value) {
  let roomName = String(value || "");
  try {
    roomName = decodeURIComponent(roomName);
  } catch {
    // Keep the original value when it is not URI encoded.
  }
  return roomName.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 10);
}

function touchMultiplayerRoom(room, playerId, token) {
  const now = Date.now();
  const player = room.players.find((item) => item.id === playerId && item.token === token);
  if (player) player.lastSeen = now;
  syncMultiplayerRoundState(room);
  room.updatedAt = now;
}

function syncMultiplayerRoundState(room) {
  const activePlayers = getActiveMultiplayerPlayers(room);
  if (!activePlayers.length) {
    room.roundAdvanceAt = 0;
    room.status = "playing";
    return;
  }
  if (activePlayers.every((item) => item.finished)) {
    if (!room.roundAdvanceAt) room.roundAdvanceAt = Date.now() + 3_000;
    room.status = "finished";
    return;
  }
  room.status = "playing";
  if (!activePlayers.every((item) => Number(item.completedRound ?? -1) >= room.roundIndex)) {
    room.roundAdvanceAt = 0;
    return;
  }
  if (!room.roundAdvanceAt) room.roundAdvanceAt = Date.now() + 3_000;
  if (Date.now() >= room.roundAdvanceAt) {
    room.roundIndex += 1;
    room.roundAdvanceAt = 0;
    room.players.forEach((item) => { item.readyRound = -1; });
  }
}

function getActiveMultiplayerPlayers(room) {
  const now = Date.now();
  return room.players.filter((item) => item.isTestPlayer || now - Number(item.lastSeen || room.createdAt) < 30_000);
}

function getMultiplayerHostId(room) {
  return room.hostId || room.players[0]?.id;
}

function isMultiplayerHostConnected(room) {
  const host = room.players.find((player) => player.id === getMultiplayerHostId(room));
  return Boolean(host && Date.now() - Number(host.lastSeen || room.createdAt) < 30_000);
}

function multiplayerRoomResponse(room, privatePlayer = null) {
  const now = Date.now();
  return {
    roomName: room.roomName,
    config: room.config,
    seed: room.seed,
    roundIndex: room.roundIndex,
    roundAdvanceAt: Number(room.roundAdvanceAt || 0),
    status: room.status,
    testMode: Boolean(room.testMode),
    testBotCount: Number(room.testBotCount || 0),
    players: room.players.map(({ id, name, emoji, score, bonusScore, readyRound, completedRound, finished, lastSeen, isTestPlayer }) => ({
      id, name, emoji, score, bonusScore: Number(bonusScore || 0), readyRound, completedRound, finished, isTestPlayer: Boolean(isTestPlayer), connected: Boolean(isTestPlayer) || now - Number(lastSeen || room.createdAt) < 30_000
    })).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name)),
    player: privatePlayer ? { id: privatePlayer.id, token: privatePlayer.token, isHost: privatePlayer.id === getMultiplayerHostId(room) } : undefined
  };
}

const impostor_WORD_SETS = {
  general: [
    ["aeropuerto", "lugar de viaje"], ["pizza", "comida"], ["paraguas", "objeto de lluvia"], ["guitarra", "objeto musical"],
    ["biblioteca", "lugar silencioso"], ["volcan", "naturaleza"], ["doctor", "profesion"], ["chocolate", "comida dulce"],
    ["bicicleta", "transporte"], ["cine", "lugar de ocio"], ["espejo", "objeto de casa"], ["pinguino", "animal"],
    ["castillo", "edificio"], ["cohete", "espacio"], ["playa", "lugar de vacaciones"], ["tren", "transporte"],
    ["camara", "objeto tecnologico"], ["futbol", "deporte"], ["almohada", "objeto de dormitorio"], ["restaurante", "lugar publico"],
    ["diamante", "objeto valioso"], ["museo", "lugar cultural"], ["cafe", "bebida"], ["muneco de nieve", "cosa de invierno"],
    ["pirata", "personaje"], ["escuela", "lugar diario"], ["vela", "objeto de casa"], ["baloncesto", "deporte"],
    ["elefante", "animal"], ["hospital", "lugar publico"], ["ordenador", "objeto tecnologico"], ["bocadillo", "comida"],
    ["bombero", "profesion"], ["isla", "geografia"], ["arcoiris", "cosa del cielo"], ["submarino", "transporte"],
    ["mochila", "objeto personal"], ["circo", "lugar de ocio"], ["telescopio", "objeto cientifico"], ["cascada", "naturaleza"],
    ["sushi", "comida"], ["detective", "personaje"], ["teclado", "objeto tecnologico"], ["mercado", "lugar de compras"],
    ["planeta", "espacio"], ["cepillo de dientes", "objeto de bano"], ["jungla", "naturaleza"], ["violin", "objeto musical"]
  ].map(([word, hint]) => ({ word, hint })),
  celebrities: [
    ["Aitana", "Segundo intento"], ["Rosalia", "Sobremesa industrial"], ["Bad Bunny", "Archipielago"], ["Shakira", "Barranquilla"],
    ["Ibai Llanos", "Nobleza digital"], ["David Bisbal", "Ave"], ["Enrique Iglesias", "Apellido pesado"], ["Quevedo", "Islas y numeros"],
    ["Lola Indigo", "Cambio de color"], ["Ana Mena", "Sanremo"], ["C. Tangana", "Demasiado tarde"], ["Rauw Alejandro", "Orbita"],
    ["Karol G", "Inicial doble"], ["Taylor Swift", "Regrabacion"], ["Beyonce", "Destiny"], ["Harry Styles", "Residencia"],
    ["Justin Bieber", "Descubrimiento casero"], ["Lady Gaga", "Carne"], ["Rihanna", "Barbados"], ["Miley Cyrus", "Demolicion"],
    ["Zendaya", "Doble identidad"], ["Pedro Pascal", "Escolta"], ["Leonardo DiCaprio", "Veinticinco"], ["Margot Robbie", "Tonya"],
    ["Dwayne Johnson", "Lucha y cine"], ["Will Smith", "Principe occidental"], ["Tom Holland", "Bailo bajo la lluvia"], ["Jennifer Aniston", "Corte noventero"],
    ["Jenna Ortega", "Baile viral"], ["Mario Casas", "Hache"], ["Blanca Suarez", "Telefonistas"], ["Belen Esteban", "Ambiciones"],
    ["David Broncano", "Dinero y sexo"], ["Jordi Wild", "Cueva"], ["El Rubius", "Noruega"], ["AuronPlay", "Telefono oxidado"],
    ["IlloJuan", "Andalucia digital"], ["Fernando Alonso", "Treinta y tres"], ["Carlos Sainz", "Dos generaciones"], ["Rafa Nadal", "Decimocuarta"],
    ["Sergio Ramos", "Minuto noventa y tres"], ["Gerard Pique", "Empresa de siete"], ["Lamine Yamal", "304"], ["Cristiano Ronaldo", "Madeira"],
    ["Leo Messi", "Servilleta"], ["Alexia Putellas", "Mollet"], ["Marc Marquez", "Hormiga"], ["Harry Potter", "Armario"],
    ["Hermione Granger", "Giratiempos"], ["Voldemort", "Diario ajeno"], ["Draco Malfoy", "Manzana"], ["Frodo Bolson", "Jardin heredado"],
    ["Gandalf", "Puente"], ["Legolas", "Cuenta absurda"], ["Darth Vader", "Mustafar"], ["Yoda", "Dagobah"],
    ["Luke Skywalker", "Tatooine"], ["Spider-Man", "Fotografo precario"], ["Iron Man", "Cueva"], ["Capitan America", "Brooklyn"],
    ["Thor", "Tuerto"], ["Loki", "Variante"], ["Thanos", "Agricultor"], ["Deadpool", "Cuarta pared"],
    ["Batman", "Callejon"], ["Joker", "Agente del caos"], ["Harley Quinn", "Psiquiatra"], ["Superman", "Periodista discreto"],
    ["Shrek", "Capas"], ["Fiona", "Maldicion nocturna"], ["Burro", "Dragona"], ["Elsa", "Guantes"],
    ["Buzz Lightyear", "Andy escrito"], ["Woody", "Serpiente en la bota"], ["Nemo", "Corriente oriental"], ["Bob Esponja", "Carne de conducir"],
    ["Homer Simpson", "Sector 7G"], ["Bart Simpson", "El Barto"], ["Pikachu", "Bosque Verde"], ["Ash Ketchum", "Pueblo Paleta"],
    ["Mario Bros", "Reino Champinon"], ["Luigi", "Mansion"], ["Sonic", "Anillos perdidos"], ["Goku", "Abuelo adoptivo"],
    ["Vegeta", "Numero dos"], ["Naruto", "Monte de rostros"], ["Luffy", "East Blue"], ["Eleven", "Laboratorio"],
    ["Walter White", "Lavado de coches"], ["Jon Snow", "Aegon"], ["Daenerys Targaryen", "Meereen"], ["Barbie", "Mundo real"],
    ["Ken", "Patriarcado ecuestre"], ["Indiana Jones", "Profesor de arqueologia"], ["Jack Sparrow", "Brujula defectuosa"], ["Rocky Balboa", "Filadelfia"],
    ["Terminator", "Skynet"], ["Torrente", "Atleti"], ["Amador Rivas", "Capitan Salami"], ["Antonio Recio", "Mariscos"],
    ["Mortadelo", "T.I.A."], ["Pocoyo", "Narrador britanico"], ["Don Limpio", "Pendiente"], ["Pablo Iglesias", "Chalet"],
    ["Abascal", "Chaleco"], ["Kiko Rivera", "Paquirrin"], ["Jordi Urtado", "Antiguedad"], ["Carles Puigdemont", "Gafas"],
    ["Isabel Diaz Ayuso", "Residencias"], ["Irene Montero", "Agenda 2030"], ["Omar Montes", "Pan Bendito"], ["Pedro Sanchez", "Mafioso"],
    ["Georgina Rodriguez", "Jaca"], ["Risto Mejide", "Chester"], ["Chicote", "Cuchillo rojo"]
  ].map(([word, hint]) => ({ word, hint }))
};

async function createEmojiCodeRoomWorker(request, env) {
  if (!env.LEADERBOARD_DB) return json({ error: "El almacenamiento de salas no está configurado" }, 503);
  try {
    const room = createEmojiCodeRoom(await request.json().catch(() => ({})));
    const existing = await loadEmojiCodeRoom(room.key, env);
    if (existing && isEmojiCodeHostConnected(existing)) return json({ error: "El nombre de sala ya está en uso" }, 409);
    if (existing) await env.LEADERBOARD_DB.prepare("DELETE FROM multiplayer_rooms WHERE room_key = ?").bind(emojiCodeStorageKey(room.key)).run();
    await saveEmojiCodeRoom(room, env, true);
    return json(emojiCodeRoomResponse(room, room.players[0], room.players[0]), 201);
  } catch (error) { return sendEmojiCodeErrorWorker(error); }
}

async function listEmojiCodeRoomsWorker(env) {
  if (!env.LEADERBOARD_DB) return json({ error: "El almacenamiento de salas no está configurado" }, 503);
  const result = await env.LEADERBOARD_DB.prepare("SELECT state_json AS stateJson FROM multiplayer_rooms WHERE room_key LIKE 'emojicode:%'").all();
  const rooms = (result.results || [])
    .map((row) => { try { return JSON.parse(row.stateJson); } catch { return null; } })
    .filter((room) => room?.status === "lobby" && isEmojiCodeHostConnected(room))
    .sort((a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0))
    .map(emojiCodeDirectoryEntry);
  return json({ rooms });
}

async function getEmojiCodeRoomWorker(roomName, request, env) {
  const room = await loadEmojiCodeRoom(normalizeEmojiCodeKey(roomName), env);
  if (!room) return json({ error: "Sala no encontrada" }, 404);
  const url = new URL(request.url);
  const sessionPlayer = touchEmojiCodeRoom(room, url.searchParams.get("playerId"), url.searchParams.get("token"));
  const viewer = resolveEmojiCodeTestViewPlayer(room, sessionPlayer, url.searchParams.get("viewPlayerId"));
  const response = emojiCodeRoomResponse(room, viewer, sessionPlayer);
  await saveEmojiCodeRoom(room, env).catch(() => false);
  return json(response);
}

async function searchEmojiCodeMoviesWorker(roomName, request, env) {
  try {
    const room = await loadEmojiCodeRoom(normalizeEmojiCodeKey(roomName), env);
    if (!room) return json({ error: "Sala no encontrada" }, 404);
    const url = new URL(request.url);
    const sessionPlayer = touchEmojiCodeRoom(room, url.searchParams.get("playerId"), url.searchParams.get("token"));
    const viewer = resolveEmojiCodeTestViewPlayer(room, sessionPlayer, url.searchParams.get("viewPlayerId"));
    await saveEmojiCodeRoom(room, env).catch(() => false);
    return json({ matches: searchEmojiCodeMovies(room, viewer, url.searchParams.get("q"), 8) });
  } catch (error) { return sendEmojiCodeErrorWorker(error); }
}

async function handleEmojiCodeActionWorker(request, roomName, action, env) {
  const key = normalizeEmojiCodeKey(roomName);
  const body = await request.json().catch(() => ({}));
  try {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const room = await loadEmojiCodeRoom(key, env);
      if (!room) return json({ error: "Sala no encontrada" }, 404);
      let viewer;
      let sessionPlayer;
      if (action === "join") {
        viewer = joinEmojiCodeRoom(room, body);
        sessionPlayer = viewer;
      }
      else {
        sessionPlayer = authenticateEmojiCodePlayer(room, body);
        const actingPlayer = resolveEmojiCodeTestViewPlayer(room, sessionPlayer, body.asPlayerId);
        if (action === "start") startEmojiCodeGame(room, sessionPlayer);
        else if (action === "title") submitEmojiCodeTitle(room, actingPlayer, body.title, body.code);
        else if (action === "reroll-movie") rerollEmojiCodeMovie(room, actingPlayer);
        else if (action === "code") submitEmojiCode(room, actingPlayer, body.code);
        else if (action === "guess") submitEmojiCodeGuess(room, actingPlayer, body.guess);
        else if (action === "advance") advanceEmojiCodeTurn(room, sessionPlayer);
        else if (action === "restart") restartEmojiCodeGame(room, sessionPlayer);
        else if (action === "kick") kickEmojiCodePlayer(room, sessionPlayer, String(body.targetPlayerId || ""));
        else if (action === "leave") {
          if (leaveEmojiCodeRoom(room, sessionPlayer).closeRoom) {
            await env.LEADERBOARD_DB.prepare("DELETE FROM multiplayer_rooms WHERE room_key = ?").bind(emojiCodeStorageKey(key)).run();
            return json({ ok: true });
          }
        }
        viewer = resolveEmojiCodeTestViewPlayer(room, sessionPlayer, body.asPlayerId);
      }
      if (await saveEmojiCodeRoom(room, env)) {
        if (action === "leave") return json({ ok: true });
        return json(emojiCodeRoomResponse(room, viewer, sessionPlayer), action === "join" ? 201 : 200);
      }
    }
    throw new EmojiCodeError("La sala cambió al mismo tiempo; inténtalo de nuevo", 409);
  } catch (error) { return sendEmojiCodeErrorWorker(error); }
}

async function loadEmojiCodeRoom(key, env) {
  if (!key || !env.LEADERBOARD_DB) return null;
  const row = await env.LEADERBOARD_DB.prepare("SELECT state_json AS stateJson, updated_at AS updatedAt FROM multiplayer_rooms WHERE room_key = ?")
    .bind(emojiCodeStorageKey(key)).first();
  return row?.stateJson ? { ...JSON.parse(row.stateJson), _version: row.updatedAt } : null;
}

async function saveEmojiCodeRoom(room, env, create = false) {
  const storageKey = emojiCodeStorageKey(room.key);
  const version = `${Date.now()}-${crypto.randomUUID()}`;
  const stored = { ...room };
  delete stored._version;
  if (create) {
    await env.LEADERBOARD_DB.prepare("INSERT INTO multiplayer_rooms (room_key, state_json, updated_at) VALUES (?, ?, ?)")
      .bind(storageKey, JSON.stringify(stored), version).run();
    room._version = version;
    return true;
  }
  const result = await env.LEADERBOARD_DB.prepare("UPDATE multiplayer_rooms SET state_json = ?, updated_at = ? WHERE room_key = ? AND updated_at = ?")
    .bind(JSON.stringify(stored), version, storageKey, room._version || "").run();
  if (!result.meta?.changes) return false;
  room._version = version;
  return true;
}

function emojiCodeStorageKey(key) { return `emojicode:${key}`; }

function sendEmojiCodeErrorWorker(error) {
  if (error instanceof EmojiCodeError) return json({ error: error.message }, error.status);
  throw error;
}

async function createWordDuelRoomWorker(request, env) {
  if (!env.LEADERBOARD_DB) return json({ error: "El almacenamiento de salas no está configurado" }, 503);
  try {
    const room = createWordDuelRoom(await request.json().catch(() => ({})));
    const existing = await loadWordDuelRoom(room.key, env);
    if (existing && isWordDuelHostConnected(existing)) return json({ error: "El nombre de sala ya está en uso" }, 409);
    if (existing) await env.LEADERBOARD_DB.prepare("DELETE FROM multiplayer_rooms WHERE room_key = ?").bind(wordDuelStorageKey(room.key)).run();
    await saveWordDuelRoom(room, env, true);
    return json(wordDuelRoomResponse(room, room.players[0]), 201);
  } catch (error) { return sendWordDuelErrorWorker(error); }
}

async function listWordDuelRoomsWorker(env) {
  if (!env.LEADERBOARD_DB) return json({ error: "El almacenamiento de salas no está configurado" }, 503);
  const result = await env.LEADERBOARD_DB.prepare("SELECT state_json AS stateJson FROM multiplayer_rooms WHERE room_key LIKE 'wordduel:%'").all();
  const rooms = (result.results || [])
    .map((row) => { try { return JSON.parse(row.stateJson); } catch { return null; } })
    .filter((room) => room?.status === "lobby" && !room.testMode && isWordDuelHostConnected(room))
    .sort((a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0))
    .map((room) => {
      const playerLimit = Number(room.config?.playerLimit || 10);
      return {
        roomName: room.roomName,
        playerCount: room.players.length,
        playerLimit,
        full: room.players.length >= playerLimit,
        players: room.players.map((player) => player.name),
        updatedAt: Number(room.updatedAt || room.createdAt || 0)
      };
    });
  return json({ rooms });
}

async function getWordDuelRoomWorker(roomName, request, env) {
  const room = await loadWordDuelRoom(normalizeWordDuelKey(roomName), env);
  if (!room) return json({ error: "Sala no encontrada" }, 404);
  const url = new URL(request.url);
  const viewer = touchWordDuelRoom(room, url.searchParams.get("playerId"), url.searchParams.get("token"));
  await saveWordDuelRoom(room, env).catch(() => false);
  return json(wordDuelRoomResponse(room, viewer));
}

async function handleWordDuelActionWorker(request, roomName, action, env) {
  const key = normalizeWordDuelKey(roomName);
  const body = await request.json().catch(() => ({}));
  if (action === "leave") {
    try {
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const room = await loadWordDuelRoom(key, env);
        if (!room) return json({ ok: true });
        const player = authenticateWordDuelPlayer(room, body);
        if (leaveWordDuelPlayer(room, player).closeRoom) {
          await env.LEADERBOARD_DB.prepare("DELETE FROM multiplayer_rooms WHERE room_key = ?").bind(wordDuelStorageKey(key)).run();
          return json({ ok: true });
        }
        if (await saveWordDuelRoom(room, env)) return json({ ok: true });
      }
      throw new WordDuelError("La sala cambió al mismo tiempo; inténtalo de nuevo", 409);
    } catch (error) { return sendWordDuelErrorWorker(error); }
  }
  try {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const room = await loadWordDuelRoom(key, env);
      if (!room) return json({ error: "Sala no encontrada" }, 404);
      let viewer;
      if (action === "join") viewer = addWordDuelPlayer(room, body);
      else {
        viewer = authenticateWordDuelPlayer(room, body);
        if (action === "start") startWordDuelGame(room, viewer);
        else if (action === "proposal") submitWordDuelProposal(room, viewer, body.word);
        else if (action === "guess") submitWordDuelGuess(room, viewer, body.word);
        else if (action === "advance") advanceWordDuelRound(room, viewer);
        else if (action === "restart") restartWordDuelGame(room, viewer);
        else if (action === "kick") kickWordDuelPlayer(room, viewer, String(body.targetPlayerId || ""));
      }
      if (await saveWordDuelRoom(room, env)) return json(wordDuelRoomResponse(room, viewer), action === "join" ? 201 : 200);
    }
    throw new WordDuelError("La sala cambió al mismo tiempo; inténtalo de nuevo", 409);
  } catch (error) { return sendWordDuelErrorWorker(error); }
}

async function loadWordDuelRoom(key, env) {
  if (!key || !env.LEADERBOARD_DB) return null;
  const row = await env.LEADERBOARD_DB.prepare("SELECT state_json AS stateJson, updated_at AS updatedAt FROM multiplayer_rooms WHERE room_key = ?")
    .bind(wordDuelStorageKey(key)).first();
  return row?.stateJson ? { ...JSON.parse(row.stateJson), _version: row.updatedAt } : null;
}

async function saveWordDuelRoom(room, env, create = false) {
  const storageKey = wordDuelStorageKey(room.key);
  const version = `${Date.now()}-${crypto.randomUUID()}`;
  const stored = { ...room };
  delete stored._version;
  if (create) {
    await env.LEADERBOARD_DB.prepare("INSERT INTO multiplayer_rooms (room_key, state_json, updated_at) VALUES (?, ?, ?)")
      .bind(storageKey, JSON.stringify(stored), version).run();
    room._version = version;
    return true;
  }
  const result = await env.LEADERBOARD_DB.prepare("UPDATE multiplayer_rooms SET state_json = ?, updated_at = ? WHERE room_key = ? AND updated_at = ?")
    .bind(JSON.stringify(stored), version, storageKey, room._version || "").run();
  if (!result.meta?.changes) return false;
  room._version = version;
  return true;
}

function wordDuelStorageKey(key) { return `wordduel:${key}`; }

function isWordDuelHostConnected(room) {
  const host = room.players.find((player) => player.id === room.hostId);
  return Boolean(host && Date.now() - Number(host.lastSeen || room.createdAt) < 30_000);
}

function sendWordDuelErrorWorker(error) {
  if (error instanceof WordDuelError) return json({ error: error.message }, error.status);
  throw error;
}

async function listScoreboardRooms(env) {
  if (!env.LEADERBOARD_DB) return json({ error: "Scoreboard storage is not configured" }, 503);
  const result = await env.LEADERBOARD_DB.prepare(
    "SELECT state_json AS stateJson FROM multiplayer_rooms WHERE room_key LIKE 'scoreboard:%'"
  ).all();
  const rooms = (result.results || [])
    .map((row) => {
      try { return JSON.parse(row.stateJson); } catch { return null; }
    })
    .filter((room) => room && isScoreboardHostConnected(room))
    .sort((a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0))
    .map(scoreboardDirectoryEntry);
  return json({ rooms });
}

async function listActiveGameRooms(env, prefix, hostConnected, canJoin) {
  if (!env.LEADERBOARD_DB) return json({ error: "Room storage is not configured" }, 503);
  const query = prefix
    ? "SELECT state_json AS stateJson FROM multiplayer_rooms WHERE room_key LIKE ?"
    : "SELECT state_json AS stateJson FROM multiplayer_rooms WHERE room_key NOT LIKE '%:%'";
  const statement = env.LEADERBOARD_DB.prepare(query);
  const result = prefix ? await statement.bind(`${prefix}:%`).all() : await statement.all();
  const rooms = (result.results || [])
    .map((row) => {
      try { return JSON.parse(row.stateJson); } catch { return null; }
    })
    .filter((room) => room && hostConnected(room) && canJoin(room))
    .sort((a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0))
    .map(gameDirectoryEntry);
  return json({ rooms });
}

function gameDirectoryEntry(room) {
  const playerLimit = Number(room.config?.playerLimit || room.maxPlayers || room.playerLimit || 0);
  return {
    roomName: room.roomName || room.name || "",
    playerCount: Array.isArray(room.players) ? room.players.filter((player) => !player.isTestPlayer).length : 0,
    playerLimit,
    status: room.status || "",
    updatedAt: Number(room.updatedAt || room.createdAt || 0)
  };
}

function isLobbyRoomJoinable(room) {
  const players = Array.isArray(room.players) ? room.players : [];
  return room.status === "lobby" && !room.testMode && (!room.config?.playerLimit || players.length < Number(room.config.playerLimit));
}

function isMultiplayerRoomJoinable(room) {
  const players = Array.isArray(room.players) ? room.players : [];
  return room.status !== "finished" && Number(room.roundIndex || 0) <= 0 && players.length < 12;
}

function isWolfRoomJoinable(room) {
  return room.status !== "finished" && !room.testMode;
}

async function createScoreboardRoom(request, env) {
  if (!env.LEADERBOARD_DB) return json({ error: "Scoreboard storage is not configured" }, 503);
  const room = normalizeNewScoreboardRoom(await request.json().catch(() => ({})));
  if (!room) return json({ error: "Invalid room, administrator, or scoreboard settings" }, 400);
  room.passwordHash = room.password ? await hashScoreboardPassword(room.password) : "";
  delete room.password;
  const existing = await loadScoreboardRoom(room.key, env);
  if (existing && isScoreboardHostConnected(existing)) return json({ error: "Room name is already in use" }, 409);
  if (existing) await env.LEADERBOARD_DB.prepare("DELETE FROM multiplayer_rooms WHERE room_key = ?").bind(scoreboardStorageKey(room.key)).run();
  await saveScoreboardRoom(room, env, true);
  return json(scoreboardRoomResponse(room, true), 201);
}

async function getScoreboardRoom(roomName, request, env) {
  const room = await loadScoreboardRoom(normalizeScoreboardRoomKey(roomName), env);
  if (!room) return json({ error: "Room not found" }, 404);
  const url = new URL(request.url);
  if (authenticateScoreboardHost(room, { hostId: url.searchParams.get("hostId"), token: url.searchParams.get("token") })) {
    room.lastHostSeen = Date.now();
    room._touchOnly = true;
    await saveScoreboardRoom(room, env);
  }
  return json(scoreboardRoomResponse(room));
}

async function handleScoreboardAction(request, roomName, action, env) {
  const key = normalizeScoreboardRoomKey(roomName);
  const room = await loadScoreboardRoom(key, env);
  if (!room) return json({ error: "Room not found" }, 404);
  const body = await request.json().catch(() => ({}));
  if (action === "join") return joinScoreboardRoom(room, body, env);
  if (action === "log") return json({ events: [...getScoreboardActivityLog(room)].sort((a, b) => Number(a.createdAt || 0) - Number(b.createdAt || 0)) });
  if (room.status === "completed" && action !== "leave") {
    return json({ error: "Scoreboard session is already complete" }, 409);
  }
  if (action === "player-cell") {
    const player = authenticateScoreboardPlayer(room, body);
    const roundIndex = normalizeScoreboardRoundIndex(body.roundIndex, room);
    const value = normalizeScoreboardValue(body.value, true);
    if (!room.playersCanEdit) return json({ error: "Player score editing is disabled" }, 403);
    if (room.status !== "active") return json({ error: "Current game is not active" }, 409);
    if (!player || roundIndex < 0 || value === undefined) return json({ error: "Invalid score cell" }, 400);
    if (roundIndex !== getScoreboardCurrentRound(room)) return json({ error: "Players can only edit the current round" }, 403);
    const previousValue = player.scores[roundIndex];
    player.scores[roundIndex] = value;
    addScoreboardScoreEvent(room, player.id, player.name, [{ player, roundIndex, previousValue, value }]);
    markScoreboardChanged(room);
    await saveScoreboardRoom(room, env);
    return json(scoreboardRoomResponse(room));
  }
  if (action === "player-role") {
    const player = authenticateScoreboardPlayer(room, body);
    const roundIndex = normalizeScoreboardRoundIndex(body.roundIndex, room);
    const role = normalizeScoreboardRole(body.role);
    if (normalizeScoreboardGameType(room.gameType) !== "traitors-aboard") return json({ error: "Room game does not support roles" }, 409);
    if (!room.playersCanEdit) return json({ error: "Player role editing is disabled" }, 403);
    if (room.status !== "active") return json({ error: "Current game is not active" }, 409);
    if (!player || roundIndex < 0 || (body.role && !role)) return json({ error: "Invalid player role" }, 400);
    if (roundIndex !== getScoreboardCurrentRound(room)) return json({ error: "Players can only edit the current round" }, 403);
    room.roundRoles = normalizeScoreboardRoundRoles(room.roundRoles, room.roundCount, new Set(room.players.map((item) => item.id)));
    const previousRole = normalizeScoreboardRole(room.roundRoles[roundIndex].roles[player.id]);
    if (role) room.roundRoles[roundIndex].roles[player.id] = role;
    else delete room.roundRoles[roundIndex].roles[player.id];
    if (previousRole !== role) addScoreboardLogEvent(room, { type: "player-role", actorId: player.id, actorName: player.name, playerId: player.id, playerName: player.name, roundIndex, previousRole, role });
    room.updatedAt = Date.now();
    await saveScoreboardRoom(room, env);
    return json(scoreboardRoomResponse(room));
  }
  if (!authenticateScoreboardHost(room, body)) return json({ error: "Only room administrator can edit scoreboard" }, 403);
  room.lastHostSeen = Date.now();

  if (action === "players") {
    const previousPlayers = room.players.map((player) => ({ id: player.id, name: player.name }));
    const players = normalizeScoreboardPlayerList(body.players, room);
    if (!players) return json({ error: "Player names must be unique and valid" }, 400);
    room.players = players;
    room.roundRoles = normalizeScoreboardRoundRoles(room.roundRoles, room.roundCount, new Set(players.map((player) => player.id)));
    room.nextPosition = Math.max(room.nextPosition, ...players.map((player) => Number(player.position || 0) + 1), 1);
    if (JSON.stringify(previousPlayers) !== JSON.stringify(players.map((player) => ({ id: player.id, name: player.name })))) addScoreboardLogEvent(room, { type: "players-updated", actorId: room.hostId, actorName: room.hostName, previousPlayers, players: players.map((player) => ({ id: player.id, name: player.name })) });
    markScoreboardChanged(room);
  } else if (action === "cell") {
    const player = room.players.find((item) => item.id === String(body.playerId || ""));
    const roundIndex = normalizeScoreboardRoundIndex(body.roundIndex, room);
    const value = normalizeScoreboardValue(body.value, true);
    if (!player || roundIndex < 0 || value === undefined) return json({ error: "Invalid score cell" }, 400);
    const previousValue = player.scores[roundIndex];
    player.scores[roundIndex] = value;
    addScoreboardScoreEvent(room, room.hostId, room.hostName, [{ player, roundIndex, previousValue, value }]);
    markScoreboardChanged(room);
  } else if (action === "player") {
    const player = room.players.find((item) => item.id === String(body.targetPlayerId || ""));
    const name = normalizeScoreboardName(body.name);
    const scores = normalizeScoreboardScores(body.scores, room.roundCount);
    const duplicate = room.players.some((item) => item.id !== player?.id && item.name.toLocaleLowerCase() === name.toLocaleLowerCase());
    if (!player || !name || !scores || duplicate) return json({ error: "Invalid or duplicate player" }, 400);
    const previousName = player.name;
    const changes = scores.map((value, roundIndex) => ({ player, roundIndex, previousValue: player.scores[roundIndex], value }));
    player.name = name;
    player.scores = scores;
    if (previousName !== name) addScoreboardLogEvent(room, { type: "player-renamed", actorId: room.hostId, actorName: room.hostName, playerId: player.id, previousName, playerName: name });
    addScoreboardScoreEvent(room, room.hostId, room.hostName, changes);
    markScoreboardChanged(room);
  } else if (action === "kick") {
    const targetId = String(body.targetPlayerId || "");
    const removedPlayer = room.players.find((item) => item.id === targetId);
    room.players = room.players.filter((item) => item.id !== targetId);
    if (!targetId || !removedPlayer) return json({ error: "Player not found" }, 404);
    room.roundRoles = normalizeScoreboardRoundRoles(room.roundRoles, room.roundCount, new Set(room.players.map((player) => player.id)));
    addScoreboardLogEvent(room, { type: "player-removed", actorId: room.hostId, actorName: room.hostName, playerId: removedPlayer.id, playerName: removedPlayer.name });
    markScoreboardChanged(room);
  } else if (action === "round") {
    if (room.roundCount >= 80) return json({ error: "Maximum round count reached" }, 409);
    room.roundRoles = normalizeScoreboardRoundRoles(room.roundRoles, room.roundCount, new Set(room.players.map((player) => player.id)));
    room.roundCount += 1;
    room.roundRoles.push({ winner: "", roles: {} });
    room.players.forEach((player) => player.scores.push(null));
    addScoreboardLogEvent(room, { type: "round-added", actorId: room.hostId, actorName: room.hostName, roundIndex: room.roundCount - 1 });
    markScoreboardChanged(room);
  } else if (action === "delete-round") {
    const roundIndex = normalizeScoreboardRoundIndex(body.roundIndex, room);
    const currentRound = getScoreboardCurrentRound(room);
    if (room.roundCount <= 1) return json({ error: "Scoreboard must keep at least one round" }, 409);
    if (roundIndex < 0) return json({ error: "Invalid round" }, 400);
    room.roundRoles = normalizeScoreboardRoundRoles(room.roundRoles, room.roundCount, new Set(room.players.map((player) => player.id)));
    const changes = room.players.map((player) => ({ player, roundIndex, previousValue: player.scores[roundIndex], value: null }));
    room.players.forEach((player) => { player.scores.splice(roundIndex, 1); });
    room.roundRoles.splice(roundIndex, 1);
    room.roundCount -= 1;
    room.currentRound = Math.max(0, Math.min(room.roundCount - 1, currentRound - (roundIndex < currentRound ? 1 : 0)));
    addScoreboardLogEvent(room, { type: "round-deleted", actorId: room.hostId, actorName: room.hostName, roundIndex });
    addScoreboardScoreEvent(room, room.hostId, room.hostName, changes);
    markScoreboardChanged(room);
  } else if (action === "round-score") {
    const roundIndex = normalizeScoreboardRoundIndex(body.roundIndex, room);
    const hasAmount = Object.prototype.hasOwnProperty.call(body, "amount") && body.amount !== null && String(body.amount).trim() !== "";
    const amount = hasAmount ? normalizeScoreboardValue(body.amount, false) : 0;
    const role = normalizeScoreboardRole(body.role);
    const winner = normalizeScoreboardWinner(body.winner);
    const hasRole = Boolean(body.role);
    const hasWinner = Object.prototype.hasOwnProperty.call(body, "winner");
    const hasPlayerUpdate = hasAmount || hasRole;
    const playerIds = new Set(Array.isArray(body.playerIds) ? body.playerIds.map(String) : []);
    if (roundIndex < 0 || (hasAmount && amount === undefined) || (hasPlayerUpdate && !playerIds.size) || (!hasPlayerUpdate && !hasWinner)) return json({ error: "Invalid round update" }, 400);
    if ((hasRole || hasWinner) && normalizeScoreboardGameType(room.gameType) !== "traitors-aboard") return json({ error: "Room game does not support roles" }, 409);
    if ((hasRole && !role) || (body.winner && !winner)) return json({ error: "Invalid round roles" }, 400);
    const playersById = new Map(room.players.map((player) => [player.id, player]));
    const selectedPlayers = room.players.filter((player) => playerIds.has(player.id));
    if (hasPlayerUpdate && !selectedPlayers.length) return json({ error: "No selected players found" }, 404);
    const updates = hasPlayerUpdate ? selectedPlayers.map((player) => ({
      player,
      value: hasAmount
        ? normalizeScoreboardValue(Number(player.scores[roundIndex] || 0) + amount, false)
        : player.scores[roundIndex] === null ? 0 : player.scores[roundIndex]
    })) : [];
    if (updates.some((update) => update.value === undefined)) return json({ error: "Score is outside allowed range" }, 400);
    if (hasRole || hasWinner) {
      room.roundRoles = normalizeScoreboardRoundRoles(room.roundRoles, room.roundCount, new Set(playersById.keys()));
      const previous = room.roundRoles[roundIndex];
      const roles = { ...previous.roles };
      if (hasRole) selectedPlayers.forEach((player) => { roles[player.id] = role; });
      const next = { winner: hasWinner ? winner : previous.winner, roles };
      room.roundRoles[roundIndex] = next;
      if (JSON.stringify(previous) !== JSON.stringify(next)) addScoreboardLogEvent(room, {
        type: "round-roles",
        actorId: room.hostId,
        actorName: room.hostName,
        roundIndex,
        winner: next.winner,
        assignments: Object.entries(roles).map(([playerId, playerRole]) => ({ playerId, playerName: playersById.get(playerId).name, role: playerRole }))
      });
    }
    const changes = updates.map((update) => ({ player: update.player, roundIndex, previousValue: update.player.scores[roundIndex], value: update.value }));
    updates.forEach((update) => { update.player.scores[roundIndex] = update.value; });
    addScoreboardScoreEvent(room, room.hostId, room.hostName, changes);
    markScoreboardChanged(room);
  } else if (action === "round-meta") {
    const roundIndex = normalizeScoreboardRoundIndex(body.roundIndex, room);
    const winner = normalizeScoreboardWinner(body.winner);
    if (normalizeScoreboardGameType(room.gameType) !== "traitors-aboard") return json({ error: "Room game does not support roles" }, 409);
    if (roundIndex < 0 || !Array.isArray(body.assignments) || (body.winner && !winner)) return json({ error: "Invalid round roles" }, 400);
    const playersById = new Map(room.players.map((player) => [player.id, player]));
    const roles = {};
    for (const assignment of body.assignments) {
      const playerId = String(assignment?.playerId || "");
      const role = normalizeScoreboardRole(assignment?.role);
      if (!playersById.has(playerId) || !role) return json({ error: "Invalid round role assignment" }, 400);
      roles[playerId] = role;
    }
    room.roundRoles = normalizeScoreboardRoundRoles(room.roundRoles, room.roundCount, new Set(playersById.keys()));
    const previous = room.roundRoles[roundIndex];
    const next = { winner, roles };
    room.roundRoles[roundIndex] = next;
    if (JSON.stringify(previous) !== JSON.stringify(next)) addScoreboardLogEvent(room, {
      type: "round-roles",
      actorId: room.hostId,
      actorName: room.hostName,
      roundIndex,
      winner,
      assignments: Object.entries(roles).map(([playerId, role]) => ({ playerId, playerName: playersById.get(playerId).name, role }))
    });
    room.updatedAt = Date.now();
  } else if (action === "current-round") {
    if (!room.playersCanEdit) return json({ error: "Current round controls are disabled" }, 409);
    if (room.status !== "active") return json({ error: "Current game is not active" }, 409);
    const direction = body.direction === "next" ? 1 : body.direction === "previous" ? -1 : 0;
    const currentRound = getScoreboardCurrentRound(room);
    const nextRound = currentRound + direction;
    if (!direction || nextRound < 0 || nextRound >= room.roundCount) return json({ error: "Round limit reached" }, 409);
    const zeroChanges = fillScoreboardBlankScores(room, [currentRound]);
    addScoreboardScoreEvent(room, room.hostId, room.hostName, zeroChanges);
    room.currentRound = nextRound;
    addScoreboardActivityEvent(room, {
      type: "round",
      actorId: room.hostId,
      actorName: room.hostName,
      direction: direction > 0 ? "next" : "previous",
      roundIndex: nextRound
    });
    markScoreboardChanged(room);
  } else if (action === "sort-order") {
    const sortOrder = body.sortOrder === "asc" ? "asc" : body.sortOrder === "desc" ? "desc" : "";
    if (!sortOrder) return json({ error: "Invalid score order" }, 400);
    const previousSortOrder = room.sortOrder;
    room.sortOrder = sortOrder;
    if (previousSortOrder !== sortOrder) addScoreboardLogEvent(room, { type: "sort-order", actorId: room.hostId, actorName: room.hostName, previousSortOrder, sortOrder });
    markScoreboardChanged(room);
  } else if (action === "reset") {
    const changes = room.players.flatMap((player) => player.scores.map((previousValue, roundIndex) => ({ player, roundIndex, previousValue, value: null })));
    room.players.forEach((player) => { player.scores = Array(room.roundCount).fill(null); });
    room.roundRoles = createScoreboardRoundRoles(room.roundCount);
    addScoreboardScoreEvent(room, room.hostId, room.hostName, changes);
    addScoreboardLogEvent(room, { type: "game-restarted", actorId: room.hostId, actorName: room.hostName });
    room.status = "active";
    room.resultId = "";
    room.resultScope = "";
    room.currentRound = 0;
    room.updatedAt = Date.now();
  } else if (action === "finish") {
    if (!room.players.length) return json({ error: "Add at least one player before finishing" }, 409);
    addScoreboardScoreEvent(room, room.hostId, room.hostName, fillScoreboardBlankScores(room));
    finalizeScoreboardRoom(room, true);
    addScoreboardLogEvent(room, { type: "game-finished", actorId: room.hostId, actorName: room.hostName });
  } else if (action === "finish-all") {
    if (!room.players.length) return json({ error: "Add at least one player before finishing" }, 409);
    if (!Array.isArray(room.games) || !room.games.length) return json({ error: "No previous games to aggregate" }, 409);
    addScoreboardScoreEvent(room, room.hostId, room.hostName, fillScoreboardBlankScores(room));
    room.status = "completed";
    room.resultScope = "all";
    room.resultId = crypto.randomUUID();
    addScoreboardLogEvent(room, { type: "session-finished", actorId: room.hostId, actorName: room.hostName });
    room.updatedAt = Date.now();
  } else if (action === "new-game") {
    if (room.status !== "finished") return json({ error: "Finish current game before starting another" }, 409);
    room.games = [...normalizeScoreboardGames(room), createScoreboardGameSnapshot(room)];
    room.gameNumber = room.games.length + 1;
    room.players.forEach((player) => { player.scores = Array(room.roundCount).fill(null); });
    room.roundRoles = createScoreboardRoundRoles(room.roundCount);
    room.currentRound = 0;
    room.status = "active";
    room.resultId = "";
    room.resultScope = "";
    addScoreboardLogEvent(room, { type: "next-game", actorId: room.hostId, actorName: room.hostName, nextGameNumber: room.gameNumber });
    room.updatedAt = Date.now();
  } else if (action === "leave") {
    await env.LEADERBOARD_DB.prepare("DELETE FROM multiplayer_rooms WHERE room_key = ?").bind(scoreboardStorageKey(key)).run();
    return json({ ok: true });
  }

  await saveScoreboardRoom(room, env);
  return json(scoreboardRoomResponse(room));
}

async function joinScoreboardRoom(room, body, env) {
  if (body?.spectator) return json({ ...scoreboardRoomResponse(room), viewer: { role: "spectator" } });
  const nickname = normalizeScoreboardName(body?.nickname);
  if (!nickname) return json({ error: "Add a valid nickname" }, 400);
  if (room.passwordHash && await hashScoreboardPassword(body?.password) !== room.passwordHash) {
    return json({ error: "Incorrect room password" }, 403);
  }
  const existing = room.players.find((player) => player.name.toLocaleLowerCase() === nickname.toLocaleLowerCase());
  if (existing) {
    existing.controlToken = crypto.randomUUID() + crypto.randomUUID();
    addScoreboardActivityEvent(room, { type: "join", actorId: existing.id, actorName: existing.name, playerName: existing.name, rejoined: true });
    room.updatedAt = Date.now();
    await saveScoreboardRoom(room, env);
    return json({ ...scoreboardRoomResponse(room), viewer: { role: "player", playerId: existing.id, token: existing.controlToken, reclaimed: true } });
  }
  if (room.status === "completed") {
    return json({ ...scoreboardRoomResponse(room), viewer: { role: "spectator", sessionComplete: true } });
  }
  if (room.players.length >= 60) return json({ error: "Room player limit reached" }, 409);
  const player = createScoreboardPlayer(nickname, room.roundCount, room.nextPosition++, getScoreboardCurrentRound(room));
  room.players.push(player);
  markScoreboardChanged(room);
  addScoreboardActivityEvent(room, { type: "join", actorId: player.id, actorName: player.name, playerName: player.name, rejoined: false });
  await saveScoreboardRoom(room, env);
  return json({ ...scoreboardRoomResponse(room), viewer: { role: "player", playerId: player.id, token: player.controlToken } }, 201);
}

async function loadScoreboardRoom(key, env) {
  if (!key || !env.LEADERBOARD_DB) return null;
  const row = await env.LEADERBOARD_DB.prepare("SELECT state_json AS stateJson, updated_at AS updatedAt FROM multiplayer_rooms WHERE room_key = ?")
    .bind(scoreboardStorageKey(key)).first();
  return row?.stateJson ? { ...JSON.parse(row.stateJson), _version: row.updatedAt } : null;
}

async function saveScoreboardRoom(room, env, create = false) {
  const storageKey = scoreboardStorageKey(room.key);
  if (create) {
    const version = `${Date.now()}-${crypto.randomUUID()}`;
    await env.LEADERBOARD_DB.prepare("INSERT INTO multiplayer_rooms (room_key, state_json, updated_at) VALUES (?, ?, ?)")
      .bind(storageKey, scoreboardRoomJson(room), version).run();
    room._version = version;
    return;
  }
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const version = `${Date.now()}-${crypto.randomUUID()}`;
    const result = await env.LEADERBOARD_DB.prepare(
      "UPDATE multiplayer_rooms SET state_json = ?, updated_at = ? WHERE room_key = ? AND updated_at = ?"
    ).bind(scoreboardRoomJson(room), version, storageKey, room._version || "").run();
    if (result.meta?.changes) {
      room._version = version;
      delete room._touchOnly;
      return;
    }
    const latest = await loadScoreboardRoom(room.key, env);
    if (!latest) throw new Error("Room not found");
    if (room._touchOnly) {
      Object.assign(room, latest);
      return;
    }
    room._version = latest._version;
    room.lastHostSeen = Math.max(Number(room.lastHostSeen || 0), Number(latest.lastHostSeen || 0));
  }
  throw new Error("Room update conflict");
}

function scoreboardStorageKey(key) {
  return `scoreboard:${key}`;
}

function scoreboardRoomJson(room) {
  const stored = { ...room };
  delete stored._version;
  delete stored._touchOnly;
  return JSON.stringify(stored);
}

function normalizeNewScoreboardRoom(value) {
  const key = normalizeScoreboardRoomKey(value?.roomName);
  const roomName = String(value?.roomName || "").trim().replace(/\s+/g, " ").slice(0, 24);
  const hostName = normalizeScoreboardName(value?.hostName);
  const roundCount = Math.floor(Number(value?.roundCount));
  const sortOrder = value?.sortOrder === "asc" ? "asc" : value?.sortOrder === "desc" ? "desc" : "";
  const gameType = normalizeScoreboardGameType(value?.gameType);
  if (!key || !roomName || !hostName || !Number.isInteger(roundCount) || roundCount < 1 || roundCount > 80 || !sortOrder || (value?.gameType && !gameType)) return null;
  return {
    key,
    roomName,
    hostName,
    hostId: crypto.randomUUID(),
    token: crypto.randomUUID() + crypto.randomUUID(),
    password: String(value?.password || "").slice(0, 40),
    passwordHash: "",
    sortOrder,
    gameType,
    playersCanEdit: Boolean(value?.playersCanEdit),
    roundCount,
    roundRoles: createScoreboardRoundRoles(roundCount),
    currentRound: 0,
    players: [],
    nextPosition: 1,
    status: "active",
    resultId: "",
    resultScope: "",
    gameNumber: 1,
    games: [],
    scoreEvents: [],
    activityLog: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
    lastHostSeen: Date.now()
  };
}

function normalizeScoreboardRoomKey(value) {
  let roomName = String(value || "");
  try { roomName = decodeURIComponent(roomName); } catch { /* Keep raw value. */ }
  return roomName.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 24);
}

function normalizeScoreboardName(value) {
  const name = String(value || "").trim().replace(/\s+/g, " ").slice(0, 24);
  return name && /[\p{L}\p{N}]/u.test(name) ? name : "";
}

async function hashScoreboardPassword(value) {
  const bytes = new TextEncoder().encode(String(value || ""));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function createScoreboardPlayer(name, roundCount, position, currentRound = 0) {
  return {
    id: crypto.randomUUID(),
    controlToken: crypto.randomUUID() + crypto.randomUUID(),
    name,
    position,
    scores: Array.from({ length: roundCount }, (_, roundIndex) => roundIndex < currentRound ? 0 : null)
  };
}

function normalizeScoreboardPlayerList(value, room) {
  if (!Array.isArray(value) || value.length > 60) return null;
  const existingById = new Map(room.players.map((player) => [player.id, player]));
  const seen = new Set();
  const players = [];
  for (let index = 0; index < value.length; index += 1) {
    const name = normalizeScoreboardName(value[index]?.name);
    const nameKey = name.toLocaleLowerCase();
    if (!name || seen.has(nameKey)) return null;
    seen.add(nameKey);
    const existing = existingById.get(String(value[index]?.id || ""));
    players.push(existing
      ? { ...existing, name, position: index + 1, scores: normalizeScoreboardScores(existing.scores, room.roundCount) || Array(room.roundCount).fill(null) }
      : createScoreboardPlayer(name, room.roundCount, index + 1, getScoreboardCurrentRound(room)));
  }
  return players;
}

function normalizeScoreboardScores(value, roundCount) {
  if (!Array.isArray(value)) return null;
  const scores = [];
  for (let index = 0; index < roundCount; index += 1) {
    const score = normalizeScoreboardValue(value[index] ?? null, true);
    if (score === undefined) return null;
    scores.push(score);
  }
  return scores;
}

function normalizeScoreboardValue(value, allowNull) {
  if (allowNull && (value === null || value === "")) return null;
  const number = Number(value);
  if (!Number.isFinite(number) || Math.abs(number) > 1_000_000_000) return undefined;
  return Math.round(number * 100) / 100;
}

function normalizeScoreboardRoundIndex(value, room) {
  const roundIndex = Number(value);
  return Number.isInteger(roundIndex) && roundIndex >= 0 && roundIndex < room.roundCount ? roundIndex : -1;
}

function authenticateScoreboardHost(room, value) {
  return Boolean(room && value?.hostId === room.hostId && value?.token === room.token);
}

function normalizeScoreboardGameType(value) {
  return String(value || "") === "traitors-aboard" ? "traitors-aboard" : "";
}

function normalizeScoreboardRole(value) {
  return value === "crew" ? "crew" : value === "traitor" ? "traitor" : "";
}

function normalizeScoreboardWinner(value) {
  return value === "crew" ? "crew" : value === "traitors" ? "traitors" : "";
}

function createScoreboardRoundRoles(roundCount) {
  return Array.from({ length: Math.max(0, Number(roundCount || 0)) }, () => ({ winner: "", roles: {} }));
}

function normalizeScoreboardRoundRoles(value, roundCount, allowedPlayerIds = null) {
  const rounds = Array.isArray(value) ? value : [];
  return Array.from({ length: Math.max(0, Number(roundCount || 0)) }, (_, roundIndex) => {
    const source = rounds[roundIndex] || {};
    const roles = {};
    Object.entries(source.roles && typeof source.roles === "object" ? source.roles : {}).forEach(([playerId, roleValue]) => {
      const role = normalizeScoreboardRole(roleValue);
      if (role && (!allowedPlayerIds || allowedPlayerIds.has(playerId))) roles[playerId] = role;
    });
    return { winner: normalizeScoreboardWinner(source.winner), roles };
  });
}

function authenticateScoreboardPlayer(room, value) {
  const player = room?.players.find((item) => item.id === String(value?.playerId || ""));
  return player && value?.token === player.controlToken ? player : null;
}

function getScoreboardCurrentRound(room) {
  const currentRound = Number(room?.currentRound || 0);
  return Number.isInteger(currentRound) ? Math.max(0, Math.min(Math.max(0, Number(room?.roundCount || 1) - 1), currentRound)) : 0;
}

function getScoreboardActivityLog(room) {
  if (Array.isArray(room.activityLog)) return room.activityLog;
  return Array.isArray(room.scoreEvents) ? [...room.scoreEvents] : [];
}

function addScoreboardActivityEvent(room, details, notify = true) {
  const event = {
    id: crypto.randomUUID(),
    gameNumber: Math.max(1, Number(room.gameNumber || 1)),
    createdAt: Date.now(),
    ...details
  };
  room.activityLog = [...getScoreboardActivityLog(room), event];
  if (notify) room.scoreEvents = [...(Array.isArray(room.scoreEvents) ? room.scoreEvents : []), event].slice(-50);
  return event;
}

function addScoreboardLogEvent(room, details) {
  return addScoreboardActivityEvent(room, details, false);
}

function addScoreboardScoreEvent(room, actorId, actorName, changes) {
  const actualChanges = changes.filter((change) => change.previousValue !== change.value);
  if (!actualChanges.length) return;
  const event = addScoreboardActivityEvent(room, {
    type: "score",
    actorId,
    actorName,
    changeCount: actualChanges.length,
    changes: actualChanges.map(({ player, roundIndex, previousValue, value }) => ({
      playerId: player.id,
      playerName: player.name,
      roundIndex,
      previousValue,
      value
    }))
  }, false);
  room.scoreEvents = [...(Array.isArray(room.scoreEvents) ? room.scoreEvents : []), { ...event, changes: event.changes.slice(0, 40) }].slice(-50);
}

function fillScoreboardBlankScores(room, roundIndexes = null) {
  const targetRounds = new Set(roundIndexes || Array.from({ length: room.roundCount }, (_, roundIndex) => roundIndex));
  const changes = [];
  room.players.forEach((player) => {
    targetRounds.forEach((roundIndex) => {
      if (roundIndex < 0 || roundIndex >= room.roundCount || player.scores[roundIndex] !== null) return;
      changes.push({ player, roundIndex, previousValue: null, value: 0 });
      player.scores[roundIndex] = 0;
    });
  });
  return changes;
}

function markScoreboardChanged(room) {
  room.status = "active";
  room.resultId = "";
  room.resultScope = "";
  room.updatedAt = Date.now();
  if (isScoreboardComplete(room)) finalizeScoreboardRoom(room);
}

function isScoreboardComplete(room) {
  return room.players.length > 0 && room.players.every((player) =>
    player.scores.length >= room.roundCount && player.scores.slice(0, room.roundCount).every((score) => score !== null)
  );
}

function finalizeScoreboardRoom(room, force = false) {
  if (!force && !isScoreboardComplete(room)) return;
  room.status = "finished";
  room.resultScope = "game";
  room.resultId = crypto.randomUUID();
  room.updatedAt = Date.now();
}

function isScoreboardHostConnected(room) {
  return Date.now() - Number(room.lastHostSeen || room.createdAt) < 45_000;
}

function scoreboardDirectoryEntry(room) {
  return {
    roomName: room.roomName,
    playerCount: room.players.length,
    roundCount: room.roundCount,
    sortOrder: room.sortOrder,
    gameType: normalizeScoreboardGameType(room.gameType),
    playersCanEdit: Boolean(room.playersCanEdit),
    gameNumber: Math.max(1, Number(room.gameNumber || 1)),
    currentRound: getScoreboardCurrentRound(room),
    passwordRequired: Boolean(room.passwordHash),
    status: room.status
  };
}

function scoreboardRoomResponse(room, includeSession = false) {
  const response = {
    roomName: room.roomName,
    hostName: room.hostName,
    sortOrder: room.sortOrder,
    gameType: normalizeScoreboardGameType(room.gameType),
    playersCanEdit: Boolean(room.playersCanEdit),
    roundCount: room.roundCount,
    roundRoles: normalizeScoreboardRoundRoles(room.roundRoles, room.roundCount, new Set(room.players.map((player) => player.id))),
    currentRound: getScoreboardCurrentRound(room),
    status: room.status,
    resultId: room.resultId,
    resultScope: room.resultScope || (room.status === "finished" ? "game" : ""),
    gameNumber: Math.max(1, Number(room.gameNumber || 1)),
    games: normalizeScoreboardGames(room),
    scoreEvents: Array.isArray(room.scoreEvents) ? room.scoreEvents.slice(-50) : [],
    players: [...room.players]
      .map((player) => ({ id: player.id, name: player.name, position: player.position, scores: normalizeScoreboardScores(player.scores, room.roundCount) || Array(room.roundCount).fill(null) }))
      .sort((a, b) => {
        const direction = room.sortOrder === "asc" ? 1 : -1;
        const totalA = a.scores.reduce((sum, score) => sum + Number(score || 0), 0);
        const totalB = b.scores.reduce((sum, score) => sum + Number(score || 0), 0);
        return direction * (totalA - totalB) || a.position - b.position || a.name.localeCompare(b.name);
      }),
    updatedAt: room.updatedAt
  };
  if (includeSession) response.session = { hostId: room.hostId, token: room.token, isHost: true };
  return response;
}

function createScoreboardGameSnapshot(room) {
  return {
    number: Math.max(1, Number(room.gameNumber || 1)),
    finishedAt: Date.now(),
    roundCount: room.roundCount,
    roundRoles: normalizeScoreboardRoundRoles(room.roundRoles, room.roundCount, new Set(room.players.map((player) => player.id))),
    players: room.players.map((player) => ({
      id: player.id,
      name: player.name,
      total: player.scores.slice(0, room.roundCount).reduce((sum, score) => sum + Number(score || 0), 0)
    }))
  };
}

function normalizeScoreboardGames(room) {
  if (!Array.isArray(room.games)) return [];
  return room.games.map((game, index) => {
    const players = Array.isArray(game?.players) ? game.players.map((player) => ({
      id: String(player?.id || ""),
      name: normalizeScoreboardName(player?.name) || "Player",
      total: normalizeScoreboardValue(player?.total, false) ?? 0
    })).filter((player) => player.id) : [];
    const roundCount = Math.max(0, Number(game?.roundCount || game?.roundRoles?.length || 0));
    return {
      number: Math.max(1, Number(game?.number || index + 1)),
      finishedAt: Number(game?.finishedAt || 0),
      roundCount,
      roundRoles: normalizeScoreboardRoundRoles(game?.roundRoles, roundCount, new Set(players.map((player) => player.id))),
      players
    };
  });
}

const IMPOSTOR_TEST_IDENTITIES = [
  { name: "Bot Brújula", emoji: "🧭" },
  { name: "Bot Cometa", emoji: "☄️" },
  { name: "Bot Prisma", emoji: "🔷" },
  { name: "Bot Órbita", emoji: "🪐" },
  { name: "Bot Radar", emoji: "📡" },
  { name: "Bot Neón", emoji: "💡" },
  { name: "Bot Vector", emoji: "📐" },
  { name: "Bot Pixel", emoji: "🟪" },
  { name: "Bot Turbo", emoji: "🚀" },
  { name: "Bot Quásar", emoji: "✨" },
  { name: "Bot Cobalto", emoji: "🔵" },
  { name: "Bot Voltio", emoji: "⚡" },
  { name: "Bot Sonda", emoji: "🛰️" },
  { name: "Bot Cifra", emoji: "🔢" },
  { name: "Bot Eco", emoji: "📢" },
  { name: "Bot Delta", emoji: "🔺" },
  { name: "Bot Nova", emoji: "🌟" },
  { name: "Bot Pulso", emoji: "💫" },
  { name: "Bot Cromo", emoji: "⚙️" }
];

async function createimpostorRoom(request, env) {
  if (!env.LEADERBOARD_DB) return json({ error: "Room storage is not configured" }, 503);
  const room = normalizeNewimpostorRoom(await request.json().catch(() => ({})));
  if (!room) return json({ error: "Invalid room, player, or impostor settings" }, 400);
  const existing = await loadimpostorRoom(room.key, env);
  if (existing && isimpostorHostConnected(existing)) return json({ error: "Room name is already in use" }, 409);
  if (existing) await env.LEADERBOARD_DB.prepare("DELETE FROM multiplayer_rooms WHERE room_key = ?").bind(impostorStorageKey(room.key)).run();
  await saveimpostorRoom(room, env, true);
  return json(impostorRoomResponse(room, room.players[0], room.players[0]), 201);
}

async function joinimpostorRoom(request, roomName, env) {
  const room = await loadimpostorRoom(normalizeRoomKey(roomName), env);
  if (!room) return json({ error: "Room not found" }, 404);
  const identity = normalizeimpostorIdentity(await request.json().catch(() => ({})));
  if (!identity) return json({ error: "Invalid player details" }, 400);
  const existingPlayer = room.players.find((player) => player.name.toLocaleLowerCase() === identity.name.toLocaleLowerCase());
  if (existingPlayer) {
    if (existingPlayer.isTestPlayer) return json({ error: "Cannot join as a test bot" }, 409);
    existingPlayer.token = crypto.randomUUID() + crypto.randomUUID();
    existingPlayer.emoji = identity.emoji;
    existingPlayer.lastSeen = Date.now();
    room.updatedAt = Date.now();
    await saveimpostorRoom(room, env);
    return json(impostorRoomResponse(room, existingPlayer), 200);
  }
  if (room.testMode) return json({ error: "Test rooms do not accept more players" }, 409);
  if (room.status !== "lobby") return json({ error: "Game already started" }, 409);
  if (room.players.length >= Number(room.config.playerLimit)) return json({ error: "Room is full" }, 409);
  const player = createimpostorPlayer(identity, nextimpostorSeatNumber(room));
  room.players.push(player);
  if (room.players.length === Number(room.config.playerLimit)) assignimpostorRoles(room);
  room.updatedAt = Date.now();
  await saveimpostorRoom(room, env);
  return json(impostorRoomResponse(room, player), 201);
}

async function getimpostorRoom(roomName, request, env) {
  const room = await loadimpostorRoom(normalizeRoomKey(roomName), env);
  if (!room) return json({ error: "Room not found" }, 404);
  const url = new URL(request.url);
  const sessionPlayer = touchimpostorRoom(room, url.searchParams.get("playerId"), url.searchParams.get("token"));
  await saveimpostorRoom(room, env);
  const viewPlayer = resolveImpostorTestViewPlayer(room, sessionPlayer, url.searchParams.get("viewPlayerId"), url.searchParams.get("autoFollow") === "1");
  return json(impostorRoomResponse(room, viewPlayer, sessionPlayer));
}

async function startimpostorGame(request, roomName, env) {
  const room = await loadimpostorRoom(normalizeRoomKey(roomName), env);
  if (!room) return json({ error: "Room not found" }, 404);
  const body = await request.json().catch(() => ({}));
  const player = authenticateMultiplayerPlayer(room, body);
  if (!isImpostorHost(room, player)) return json({ error: "Only host can start" }, 403);
  if (room.status !== "lobby") return json({ error: "Game already started" }, 409);
  if (room.players.length !== Number(room.config.playerLimit)) return json({ error: "Wait for all players before starting" }, 409);
  assignimpostorRoles(room);
  await saveimpostorRoom(room, env);
  const viewPlayer = resolveImpostorTestViewPlayer(room, player, body.asPlayerId, Boolean(body.autoFollow));
  return json(impostorRoomResponse(room, viewPlayer, player));
}

async function restartimpostorGame(request, roomName, env) {
  const room = await loadimpostorRoom(normalizeRoomKey(roomName), env);
  if (!room) return json({ error: "Room not found" }, 404);
  const body = await request.json().catch(() => ({}));
  const player = authenticateMultiplayerPlayer(room, body);
  if (!isImpostorHost(room, player)) return json({ error: "Only host can restart" }, 403);
  if (room.players.length < 3) return json({ error: "Need at least 3 players" }, 409);
  assignimpostorRoles(room);
  room.updatedAt = Date.now();
  await saveimpostorRoom(room, env);
  const viewPlayer = resolveImpostorTestViewPlayer(room, player, body.asPlayerId, Boolean(body.autoFollow));
  return json(impostorRoomResponse(room, viewPlayer, player));
}

async function kickimpostorPlayer(request, roomName, env) {
  const room = await loadimpostorRoom(normalizeRoomKey(roomName), env);
  if (!room) return json({ error: "Room not found" }, 404);
  const body = await request.json().catch(() => ({}));
  const player = authenticateMultiplayerPlayer(room, body);
  const hostId = room.hostId || room.players[0]?.id;
  if (!player || player.id !== hostId) return json({ error: "Only host can kick players" }, 403);
  if (room.testMode) return json({ error: "Test bots cannot be kicked" }, 409);
  if (room.status !== "lobby") return json({ error: "Players can only be kicked before the game starts" }, 409);
  const targetId = String(body.targetPlayerId || "");
  if (!targetId || targetId === hostId) return json({ error: "Invalid player to kick" }, 400);
  const before = room.players.length;
  room.players = room.players.filter((item) => item.id !== targetId);
  if (room.players.length === before) return json({ error: "Player not found" }, 404);
  room._removedPlayerIds = [targetId];
  room.updatedAt = Date.now();
  await saveimpostorRoom(room, env);
  return json(impostorRoomResponse(room, player));
}

async function voteimpostorPlayer(request, roomName, env) {
  const room = await loadimpostorRoom(normalizeRoomKey(roomName), env);
  if (!room) return json({ error: "Room not found" }, 404);
  const body = await request.json().catch(() => ({}));
  const sessionPlayer = authenticateMultiplayerPlayer(room, body);
  const player = resolveImpostorTestViewPlayer(room, sessionPlayer, body.asPlayerId);
  if (!player || player.eliminated || !["playing", "tiebreak"].includes(room.status)) return json({ error: "Invalid vote" }, 400);
  const target = room.players.find((item) => item.id === body.targetPlayerId && !item.eliminated);
  if (!target || target.id === player.id) return json({ error: "Invalid vote target" }, 400);
  if (room.status === "tiebreak" && !room.tieCandidates?.includes(target.id)) return json({ error: "Vote only tied players" }, 400);
  room._voteRoundIndex = room.roundIndex;
  room._voteStatus = room.status;
  room.votes = { ...(room.votes || {}), [player.id]: target.id };
  player.lastSeen = Date.now();
  resolveimpostorVotesIfReady(room);
  room.updatedAt = Date.now();
  await saveimpostorRoom(room, env);
  const viewPlayer = resolveImpostorTestViewPlayer(room, sessionPlayer, body.asPlayerId, Boolean(body.autoFollow));
  return json(impostorRoomResponse(room, viewPlayer, sessionPlayer));
}

async function advanceimpostorRound(request, roomName, env) {
  const room = await loadimpostorRoom(normalizeRoomKey(roomName), env);
  if (!room) return json({ error: "Room not found" }, 404);
  const body = await request.json().catch(() => ({}));
  const player = authenticateMultiplayerPlayer(room, body);
  if (!isImpostorHost(room, player)) return json({ error: "Only host can advance" }, 403);
  if (room.status !== "round-result") return json({ error: "No round result to advance" }, 409);
  advanceimpostorRoomState(room);
  room.updatedAt = Date.now();
  await saveimpostorRoom(room, env);
  const viewPlayer = resolveImpostorTestViewPlayer(room, player, body.asPlayerId, Boolean(body.autoFollow));
  return json(impostorRoomResponse(room, viewPlayer, player));
}

async function guessimpostorWord(request, roomName, env) {
  const room = await loadimpostorRoom(normalizeRoomKey(roomName), env);
  if (!room) return json({ error: "Room not found" }, 404);
  const body = await request.json().catch(() => ({}));
  const sessionPlayer = authenticateMultiplayerPlayer(room, body);
  const player = resolveImpostorTestViewPlayer(room, sessionPlayer, body.asPlayerId);
  if (!player || player.role !== "impostor" || player.eliminated || !["playing", "tiebreak"].includes(room.status)) return json({ error: "Only active impostors can guess" }, 400);
  player.lastSeen = Date.now();
  const guess = String(body.guess || "").trim().slice(0, 40);
  if (normalizeimpostorGuess(guess) === normalizeimpostorGuess(room.word)) {
    finishimpostorGame(room, "impostors", { type: "guess-win", playerName: player.name, guess });
  } else {
    player.eliminated = true;
    room.status = "playing";
    room.votes = {};
    room.tieCandidates = [];
    room.roundIndex += 1;
    setimpostorEvent(room, { type: "guess-fail", playerName: player.name, role: player.role, guess });
    checkimpostorWinState(room);
  }
  room.updatedAt = Date.now();
  await saveimpostorRoom(room, env);
  const viewPlayer = resolveImpostorTestViewPlayer(room, sessionPlayer, body.asPlayerId, Boolean(body.autoFollow));
  return json(impostorRoomResponse(room, viewPlayer, sessionPlayer));
}

async function leaveimpostorRoom(request, roomName, env) {
  const key = normalizeRoomKey(roomName);
  const room = await loadimpostorRoom(key, env);
  if (!room) return json({ ok: true });
  const player = authenticateMultiplayerPlayer(room, await request.json().catch(() => ({})));
  if (!player || player.id !== (room.hostId || room.players[0]?.id)) return json({ error: "Only room creator can close room" }, 403);
  await env.LEADERBOARD_DB.prepare("DELETE FROM multiplayer_rooms WHERE room_key = ?").bind(impostorStorageKey(key)).run();
  return json({ ok: true });
}

async function loadimpostorRoom(key, env) {
  if (!key || !env.LEADERBOARD_DB) return null;
  const row = await env.LEADERBOARD_DB.prepare("SELECT state_json AS stateJson, updated_at AS updatedAt FROM multiplayer_rooms WHERE room_key = ?")
    .bind(impostorStorageKey(key)).first();
  return row?.stateJson ? { ...JSON.parse(row.stateJson), _version: row.updatedAt } : null;
}

async function saveimpostorRoom(room, env, create = false) {
  const storageKey = impostorStorageKey(room.key);
  if (create) {
    const version = `${Date.now()}-${crypto.randomUUID()}`;
    await env.LEADERBOARD_DB.prepare("INSERT INTO multiplayer_rooms (room_key, state_json, updated_at) VALUES (?, ?, ?)")
      .bind(storageKey, impostorRoomJson(room), version).run();
    room._version = version;
    return;
  }
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const version = `${Date.now()}-${crypto.randomUUID()}`;
    const previousVersion = room._version || "";
    const result = previousVersion
      ? await env.LEADERBOARD_DB.prepare("UPDATE multiplayer_rooms SET state_json = ?, updated_at = ? WHERE room_key = ? AND updated_at = ?")
        .bind(impostorRoomJson(room), version, storageKey, previousVersion).run()
      : await env.LEADERBOARD_DB.prepare("UPDATE multiplayer_rooms SET state_json = ?, updated_at = ? WHERE room_key = ?")
        .bind(impostorRoomJson(room), version, storageKey).run();
    if (result.meta?.changes) {
      room._version = version;
      delete room._removedPlayerIds;
      delete room._touchOnly;
      delete room._voteRoundIndex;
      delete room._voteStatus;
      return;
    }
    const latest = await loadimpostorRoom(room.key, env);
    if (!latest) throw new Error("Room not found");
    Object.assign(room, mergeimpostorRooms(latest, room));
  }
  throw new Error("Room update conflict");
}

function impostorStorageKey(key) {
  return `impostor:${key}`;
}

function impostorRoomJson(room) {
  const stored = { ...room };
  delete stored._version;
  delete stored._removedPlayerIds;
  delete stored._touchOnly;
  delete stored._voteRoundIndex;
  delete stored._voteStatus;
  return JSON.stringify(stored);
}

function normalizeNewimpostorRoom(value) {
  const key = normalizeRoomKey(value?.roomName);
  const roomName = String(value?.roomName || "").trim().replace(/\s+/g, " ").slice(0, 16);
  const identity = normalizeimpostorIdentity(value);
  const testMode = Boolean(value?.testMode);
  const testBotCount = testMode ? Math.max(2, Math.min(IMPOSTOR_TEST_IDENTITIES.length, Math.floor(Number(value?.testBotCount) || 2))) : 0;
  const testPlayerLimit = testBotCount + 1;
  const config = normalizeimpostorConfig(testMode ? { ...(value?.config || {}), playerLimit: testPlayerLimit, impostorCount: Math.max(1, Math.floor(testPlayerLimit / 4)) } : value?.config);
  if (!key || !roomName || !identity || !config) return null;
  const host = createimpostorPlayer(identity, 1);
  const room = { key, roomName, testMode, testBotCount, config, roundIndex: 0, eventId: "", status: "lobby", hostId: host.id, startingPlayerId: "", word: "", hint: "", votes: {}, tieCandidates: [], winner: "", players: [host], createdAt: Date.now(), updatedAt: Date.now() };
  if (testMode) {
    IMPOSTOR_TEST_IDENTITIES.slice(0, testBotCount).forEach((bot, index) => room.players.push(createimpostorPlayer({ ...bot, isTestPlayer: true }, index + 2)));
    assignimpostorRoles(room);
  }
  return room;
}

function normalizeimpostorConfig(value = {}) {
  const playerLimit = Math.floor(Number(value.playerLimit));
  if (!Number.isFinite(playerLimit) || playerLimit < 3) return null;
  const maximpostors = Math.max(1, Math.floor((playerLimit - 1) / 2));
  const impostorCount = Math.floor(Number(value.impostorCount));
  if (!Number.isFinite(impostorCount) || impostorCount < 1 || impostorCount > maximpostors) return null;
  const wordSet = impostor_WORD_SETS[value.wordSet] ? value.wordSet : "general";
  return { playerLimit, impostorCount, impostorHint: Boolean(value.impostorHint), wordSet };
}

function createimpostorPlayer(identity, seatNumber) {
  return { id: crypto.randomUUID(), token: crypto.randomUUID() + crypto.randomUUID(), ...identity, seatNumber, role: "", eliminated: false, lastSeen: Date.now() };
}

function normalizeimpostorIdentity(value) {
  const name = String(value?.playerName || "").trim().replace(/\s+/g, " ").slice(0, 16);
  const emoji = Array.from(String(value?.emoji || "").trim())[0] || "";
  return name && emoji ? { name, emoji } : null;
}

function nextimpostorSeatNumber(room) {
  return Math.max(0, ...room.players.map((player) => Number(player.seatNumber) || 0)) + 1;
}

function touchimpostorRoom(room, playerId, token) {
  const player = authenticateMultiplayerPlayer(room, { playerId, token });
  if (player) player.lastSeen = Date.now();
  room._touchOnly = true;
  room.updatedAt = Date.now();
  return player || null;
}

function assignimpostorRoles(room) {
  const wordSet = impostor_WORD_SETS[room.config.wordSet] || impostor_WORD_SETS.general;
  const secret = wordSet[Math.floor(Math.random() * wordSet.length)];
  const impostorIds = new Set(shuffleimpostorItems(room.players.map((player) => player.id)).slice(0, room.config.impostorCount));
  const startingPlayer = shuffleimpostorItems(room.players)[0] || null;
  room.players.forEach((player) => {
    player.role = impostorIds.has(player.id) ? "impostor" : "crew";
    player.eliminated = false;
    delete player.won;
  });
  room.word = secret.word;
  room.hint = normalizeimpostorHint(secret.hint);
  room.status = "playing";
  room.roundIndex = 1;
  room.votes = {};
  room.tieCandidates = [];
  room.winner = "";
  room.startingPlayerId = startingPlayer?.id || "";
  setimpostorEvent(room, { type: "start", startingPlayerName: startingPlayer?.name || "" });
}

function resolveimpostorVotesIfReady(room) {
  const activePlayers = getActiveimpostorPlayers(room);
  if (activePlayers.some((player) => !room.votes?.[player.id])) return;
  const counts = new Map();
  for (const targetId of Object.values(room.votes || {})) counts.set(targetId, (counts.get(targetId) || 0) + 1);
  const voteResults = buildimpostorVoteResults(room, counts);
  const high = Math.max(0, ...counts.values());
  const tiedIds = [...counts.entries()].filter(([, count]) => count === high).map(([id]) => id);
  if (tiedIds.length !== 1) {
    room.status = "round-result";
    room.pendingStatus = "tiebreak";
    room.pendingTieCandidates = tiedIds;
    room.tieCandidates = [];
    room.votes = {};
    setimpostorEvent(room, {
      type: "tie",
      names: tiedIds.map((id) => room.players.find((player) => player.id === id)?.name).filter(Boolean),
      voteResults
    });
    return;
  }
  const eliminated = room.players.find((player) => player.id === tiedIds[0]);
  if (eliminated) {
    eliminated.eliminated = true;
    setimpostorEvent(room, {
      type: "eliminated",
      playerName: eliminated.name,
      emoji: eliminated.emoji,
      role: eliminated.role,
      voteResults
    });
  }
  room.status = "round-result";
  room.pendingStatus = "playing";
  room.pendingTieCandidates = [];
  room.votes = {};
  room.tieCandidates = [];
  checkimpostorWinState(room);
}

function advanceimpostorRoomState(room) {
  const nextStatus = ["playing", "tiebreak"].includes(room.pendingStatus) ? room.pendingStatus : "playing";
  room.status = nextStatus;
  room.votes = {};
  room.tieCandidates = nextStatus === "tiebreak" ? [...(room.pendingTieCandidates || [])] : [];
  room.roundIndex += 1;
  delete room.pendingStatus;
  delete room.pendingTieCandidates;
  setimpostorEvent(room, null);
}

function checkimpostorWinState(room) {
  const active = getActiveimpostorPlayers(room);
  const impostors = active.filter((player) => player.role === "impostor").length;
  const crew = active.length - impostors;
  if (impostors <= 0) finishimpostorGame(room, "crew", room.lastEvent);
  else if (impostors >= crew) finishimpostorGame(room, "impostors", room.lastEvent);
}

function finishimpostorGame(room, winner, event) {
  room.status = "finished";
  room.winner = winner;
  room.votes = {};
  room.tieCandidates = [];
  delete room.pendingStatus;
  delete room.pendingTieCandidates;
  room.players.forEach((player) => { player.won = winner === "impostors" ? player.role === "impostor" : player.role !== "impostor"; });
  setimpostorEvent(room, event || { type: "finished" });
}

function getActiveimpostorPlayers(room) {
  return room.players.filter((player) => !player.eliminated);
}

function buildimpostorVoteResults(room, counts) {
  return [...counts.entries()]
    .map(([playerId, count]) => {
      const player = room.players.find((item) => item.id === playerId);
      const voterNames = Object.entries(room.votes || {})
        .filter(([, targetId]) => targetId === playerId)
        .map(([voterId]) => room.players.find((item) => item.id === voterId)?.name)
        .filter(Boolean);
      return {
        playerId,
        name: player?.name || "",
        emoji: player?.emoji || "",
        role: player?.role || "",
        votes: count,
        voterNames
      };
    })
    .sort((a, b) => b.votes - a.votes || a.name.localeCompare(b.name));
}

function setimpostorEvent(room, event) {
  room.eventId = crypto.randomUUID();
  room.lastEvent = event || {};
}

function mergeimpostorRooms(latest, incoming) {
  const removedIds = new Set(incoming._removedPlayerIds || []);
  const staleVote = incoming._voteRoundIndex !== undefined
    && (Number(latest.roundIndex || 0) !== Number(incoming._voteRoundIndex) || latest.status !== incoming._voteStatus);
  const merged = incoming._touchOnly ? { ...latest } : { ...incoming };
  if (staleVote) Object.assign(merged, latest);
  const players = new Map();
  for (const player of latest.players || []) {
    if (!removedIds.has(player.id)) players.set(player.id, { ...player });
  }
  for (const player of incoming.players || []) {
    if (removedIds.has(player.id)) continue;
    const current = players.get(player.id);
    if ((incoming._touchOnly || staleVote) && current) {
      players.set(player.id, {
        ...current,
        lastSeen: Math.max(Number(current.lastSeen || 0), Number(player.lastSeen || 0))
      });
      continue;
    }
    players.set(player.id, {
      ...(current || {}),
      ...player,
      lastSeen: Math.max(Number(current?.lastSeen || 0), Number(player.lastSeen || 0))
    });
  }
  merged.players = [...players.values()].sort((a, b) => Number(a.seatNumber || 0) - Number(b.seatNumber || 0));
  if (!incoming._touchOnly && !staleVote && latest.status === incoming.status && latest.roundIndex === incoming.roundIndex && ["playing", "tiebreak"].includes(incoming.status)) {
    merged.votes = { ...(latest.votes || {}), ...(incoming.votes || {}) };
    resolveimpostorVotesIfReady(merged);
  }
  merged._version = latest._version;
  merged._removedPlayerIds = incoming._removedPlayerIds;
  merged._touchOnly = incoming._touchOnly;
  merged._voteRoundIndex = incoming._voteRoundIndex;
  merged._voteStatus = incoming._voteStatus;
  return merged;
}

function shuffleimpostorItems(items) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

function normalizeimpostorGuess(value) {
  return String(value || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

function normalizeimpostorHint(value) {
  return String(value || "").trim().replace(/\s+/g, " ");
}

function isimpostorHostConnected(room) {
  const host = room.players.find((player) => player.id === (room.hostId || room.players[0]?.id));
  return Boolean(host && Date.now() - Number(host.lastSeen || room.createdAt) < 30_000);
}

function isImpostorHost(room, player) {
  return Boolean(player && player.id === (room.hostId || room.players[0]?.id));
}

function resolveImpostorTestViewPlayer(room, sessionPlayer, requestedPlayerId = "", autoFollow = false) {
  if (!room?.testMode || !isImpostorHost(room, sessionPlayer)) return sessionPlayer || null;
  const requested = room.players.find((player) => player.id === String(requestedPlayerId || ""));
  if (autoFollow && ["playing", "tiebreak"].includes(room.status)) {
    const actor = getActiveimpostorPlayers(room).find((player) => !room.votes?.[player.id]);
    if (actor) return actor;
  }
  return requested || sessionPlayer || null;
}

function impostorRoomResponse(room, privatePlayer = null, sessionPlayer = privatePlayer) {
  const now = Date.now();
  const activeCount = getActiveimpostorPlayers(room).length;
  const revealAll = room.status === "finished";
  const revealAllRoles = revealAll || Boolean(room.testMode && isImpostorHost(room, sessionPlayer));
  return {
    roomName: room.roomName,
    testMode: Boolean(room.testMode),
    config: room.config,
    roundIndex: room.roundIndex,
    eventId: room.eventId || "",
    lastEvent: room.lastEvent || null,
    status: room.status,
    winner: room.winner || "",
    startingPlayerId: room.startingPlayerId || "",
    startingPlayerName: room.players.find((player) => player.id === room.startingPlayerId)?.name || "",
    activeCount,
    votesCast: Object.keys(room.votes || {}).length,
    liveVotes: ["playing", "tiebreak"].includes(room.status) ? Object.entries(room.votes || {}).map(([voterId, targetPlayerId]) => {
      const voter = room.players.find((player) => player.id === voterId);
      const target = room.players.find((player) => player.id === targetPlayerId);
      return voter && target ? { voterId, voterName: voter.name, targetPlayerId, targetName: target.name } : null;
    }).filter(Boolean) : [],
    tieCandidates: room.tieCandidates || [],
    players: room.players.map((player) => ({
      id: player.id,
      name: player.name,
      emoji: player.emoji,
      seatNumber: player.seatNumber,
      eliminated: Boolean(player.eliminated),
      connected: Boolean(player.isTestPlayer) || now - Number(player.lastSeen || room.createdAt) < 30_000,
      isTestPlayer: Boolean(player.isTestPlayer),
      hasVoted: Boolean(room.votes?.[player.id]),
      starts: player.id === room.startingPlayerId,
      role: revealAllRoles || player.eliminated ? player.role : "",
      word: revealAll ? room.word : "",
      won: revealAll ? Boolean(player.won) : undefined
    })).sort((a, b) => a.seatNumber - b.seatNumber),
    player: privatePlayer ? {
      id: privatePlayer.id,
      sessionPlayerId: sessionPlayer?.id || privatePlayer.id,
      token: sessionPlayer?.token || privatePlayer.token,
      isHost: isImpostorHost(room, sessionPlayer),
      viewingAs: privatePlayer.id !== sessionPlayer?.id,
      role: privatePlayer.role,
      eliminated: Boolean(privatePlayer.eliminated),
      hasVoted: Boolean(room.votes?.[privatePlayer.id]),
      starts: privatePlayer.id === room.startingPlayerId,
      word: privatePlayer.role === "crew" || revealAll ? room.word : "",
      hint: privatePlayer.role === "impostor" && room.config?.impostorHint ? room.hint : "",
      won: revealAll ? Boolean(privatePlayer.won) : undefined
    } : undefined,
    test: room.testMode && isImpostorHost(room, sessionPlayer) ? { enabled: true, viewPlayerId: privatePlayer?.id || sessionPlayer?.id || "" } : null
  };
}

const MASTER_WORD_MAX_ROUNDS = 13;
const MASTER_WORD_PLAYER_COLORS = ["#ff6b6b", "#4dabf7", "#ffd43b", "#69db7c", "#b197fc", "#ffa94d", "#f783ac"];
const MASTER_WORD_TEST_IDENTITIES = [
  { name: "Bot Ambar", emoji: "\uD83D\uDFE0" },
  { name: "Bot Nube", emoji: "\u2601\uFE0F" },
  { name: "Bot Faro", emoji: "\uD83D\uDD26" },
  { name: "Bot Lince", emoji: "\uD83D\uDC3E" },
  { name: "Bot Menta", emoji: "\uD83C\uDF3F" },
  { name: "Bot Astro", emoji: "\uD83D\uDE80" }
];
const MASTER_WORDS = [
  "abeja", "abogado", "acuario", "albahaca", "almendra", "ancla", "antena", "archivo", "armadura", "asteroide",
  "bambu", "barco", "bateria", "biblioteca", "bigote", "brujula", "burbuja", "caballo", "cactus", "calabaza",
  "camaleon", "campana", "canela", "caracol", "carpeta", "castillo", "cereza", "cicatriz", "cohete", "colmena",
  "cometa", "corona", "diamante", "dragon", "embudo", "escoba", "espejo", "farol", "flauta", "galaxia",
  "girasol", "globo", "helicoptero", "herradura", "iguana", "isla", "jirafa", "laberinto", "linterna", "maleta",
  "martillo", "medusa", "microfono", "murcielago", "naranja", "nube", "orquesta", "palmera", "paraguas", "pirata",
  "pizarra", "planeta", "puente", "reloj", "robot", "sandia", "semilla", "sirena", "tambor", "telescopio",
  "tesoro", "tiburon", "tornado", "tortuga", "volcan", "zanahoria"
];

async function createMasterWordRoom(request, env) {
  if (!env.LEADERBOARD_DB) return json({ error: "Room storage is not configured" }, 503);
  const room = normalizeNewMasterWordRoom(await request.json().catch(() => ({})));
  if (!room) return json({ error: "Sala, jugador o configuracion no valida" }, 400);
  const existing = await loadMasterWordRoom(room.key, env);
  if (existing && isMasterWordHostConnected(existing)) return json({ error: "Room name is already in use" }, 409);
  if (existing) await env.LEADERBOARD_DB.prepare("DELETE FROM multiplayer_rooms WHERE room_key = ?").bind(masterWordStorageKey(room.key)).run();
  await saveMasterWordRoom(room, env, true);
  return json(masterWordRoomResponse(room, room.players[0]), 201);
}

async function joinMasterWordRoom(request, roomName, env) {
  const room = await loadMasterWordRoom(normalizeRoomKey(roomName), env);
  if (!room) return json({ error: "Room not found" }, 404);
  const identity = normalizeMasterWordIdentity(await request.json().catch(() => ({})));
  if (!identity) return json({ error: "Invalid player details" }, 400);
  const existingPlayer = room.players.find((player) => player.name.toLocaleLowerCase() === identity.name.toLocaleLowerCase());
  if (existingPlayer) {
    if (existingPlayer.isTestPlayer) return json({ error: "Cannot join as a test bot" }, 409);
    existingPlayer.token = crypto.randomUUID() + crypto.randomUUID();
    existingPlayer.emoji = identity.emoji;
    existingPlayer.lastSeen = Date.now();
    room.updatedAt = Date.now();
    await saveMasterWordRoom(room, env);
    return json(masterWordRoomResponse(room, existingPlayer));
  }
  if (room.testMode) return json({ error: "Test rooms do not accept more players" }, 409);
  if (room.status !== "lobby") return json({ error: "Game already started" }, 409);
  if (room.players.length >= Number(room.config.playerLimit)) return json({ error: "Room is full" }, 409);
  const player = createMasterWordPlayer(identity, nextMasterWordSeatNumber(room));
  room.players.push(player);
  if (room.players.length === Number(room.config.playerLimit)) startMasterWordRound(room);
  room.updatedAt = Date.now();
  await saveMasterWordRoom(room, env);
  return json(masterWordRoomResponse(room, player), 201);
}

async function getMasterWordRoom(roomName, request, env) {
  const room = await loadMasterWordRoom(normalizeRoomKey(roomName), env);
  if (!room) return json({ error: "Room not found" }, 404);
  const url = new URL(request.url);
  const sessionPlayer = touchMasterWordRoom(room, url.searchParams.get("playerId"), url.searchParams.get("token"));
  const player = resolveMasterWordTestViewPlayer(room, sessionPlayer, url.searchParams.get("viewPlayerId"), url.searchParams.get("autoFollow") === "1");
  await saveMasterWordRoom(room, env);
  return json(masterWordRoomResponse(room, player, sessionPlayer));
}

async function startMasterWordGame(request, roomName, env) {
  const room = await loadMasterWordRoom(normalizeRoomKey(roomName), env);
  if (!room) return json({ error: "Room not found" }, 404);
  const body = await request.json().catch(() => ({}));
  const sessionPlayer = authenticateMultiplayerPlayer(room, body);
  if (!isMasterWordHost(room, sessionPlayer)) return json({ error: "Only host can start" }, 403);
  if (room.status !== "lobby") return json({ error: "Game already started" }, 409);
  if (room.players.length < 3) return json({ error: "Need at least 3 players" }, 409);
  startMasterWordRound(room);
  await saveMasterWordRoom(room, env);
  const player = resolveMasterWordTestViewPlayer(room, sessionPlayer, body.asPlayerId, Boolean(body.autoFollow));
  return json(masterWordRoomResponse(room, player, sessionPlayer));
}

async function restartMasterWordGame(request, roomName, env) {
  const room = await loadMasterWordRoom(normalizeRoomKey(roomName), env);
  if (!room) return json({ error: "Room not found" }, 404);
  const body = await request.json().catch(() => ({}));
  const sessionPlayer = authenticateMultiplayerPlayer(room, body);
  if (!isMasterWordHost(room, sessionPlayer)) return json({ error: "Only host can restart" }, 403);
  resetMasterWordGame(room);
  if (room.players.length >= 3) startMasterWordRound(room);
  room.updatedAt = Date.now();
  await saveMasterWordRoom(room, env);
  const player = resolveMasterWordTestViewPlayer(room, sessionPlayer, body.asPlayerId, Boolean(body.autoFollow));
  return json(masterWordRoomResponse(room, player, sessionPlayer));
}

async function kickMasterWordPlayer(request, roomName, env) {
  const room = await loadMasterWordRoom(normalizeRoomKey(roomName), env);
  if (!room) return json({ error: "Room not found" }, 404);
  const body = await request.json().catch(() => ({}));
  const player = authenticateMultiplayerPlayer(room, body);
  const hostId = room.hostId || room.players[0]?.id;
  if (!isMasterWordHost(room, player)) return json({ error: "Only host can kick players" }, 403);
  if (room.status !== "lobby") return json({ error: "Players can only be kicked before the game starts" }, 409);
  const targetId = String(body.targetPlayerId || "");
  if (!targetId || targetId === hostId) return json({ error: "Invalid player to kick" }, 400);
  if (room.players.find((item) => item.id === targetId)?.isTestPlayer) return json({ error: "Test bots cannot be kicked" }, 409);
  const before = room.players.length;
  room.players = room.players.filter((item) => item.id !== targetId);
  if (room.players.length === before) return json({ error: "Player not found" }, 404);
  room._removedPlayerIds = [targetId];
  room.updatedAt = Date.now();
  await saveMasterWordRoom(room, env);
  return json(masterWordRoomResponse(room, player));
}

async function submitMasterWordClue(request, roomName, env) {
  const room = await loadMasterWordRoom(normalizeRoomKey(roomName), env);
  if (!room) return json({ error: "Room not found" }, 404);
  advanceMasterWordTimedState(room);
  const body = await request.json().catch(() => ({}));
  const sessionPlayer = authenticateMultiplayerPlayer(room, body);
  const player = resolveMasterWordTestViewPlayer(room, sessionPlayer, body.asPlayerId, Boolean(body.autoFollow));
  if (!player || !["clue", "reclue"].includes(room.status) || player.id === room.activePlayerId) return json({ error: "No puedes enviar pista ahora" }, 400);
  const expected = getMasterWordClueSlots(room);
  const values = Array.isArray(body.clues) ? body.clues : [body.clue];
  const clues = values.map((value) => normalizeMasterWordClue(value)).filter(Boolean).slice(0, expected);
  if (clues.length !== expected) return json({ error: expected > 1 ? `Envia ${expected} pistas` : "Envia una pista" }, 400);
  if (clues.some((clue) => !isMasterWordSingleToken(clue))) return json({ error: "La pista solo puede tener letras o numeros, sin espacios ni simbolos" }, 400);
  room._actionRoundKey = masterWordRoundKey(room);
  const clueTarget = room.status === "reclue" ? "retryClues" : "clues";
  room[clueTarget] = { ...(room[clueTarget] || {}), [player.id]: clues };
  player.lastSeen = Date.now();
  if (areMasterWordCluesReady(room)) resolveMasterWordCluePhase(room);
  room.updatedAt = Date.now();
  await saveMasterWordRoom(room, env);
  const responsePlayer = resolveMasterWordTestViewPlayer(room, sessionPlayer, body.asPlayerId, Boolean(body.autoFollow));
  return json(masterWordRoomResponse(room, responsePlayer, sessionPlayer));
}

async function guessMasterWord(request, roomName, env) {
  const room = await loadMasterWordRoom(normalizeRoomKey(roomName), env);
  if (!room) return json({ error: "Room not found" }, 404);
  advanceMasterWordTimedState(room);
  const body = await request.json().catch(() => ({}));
  const sessionPlayer = authenticateMultiplayerPlayer(room, body);
  const player = resolveMasterWordTestViewPlayer(room, sessionPlayer, body.asPlayerId, Boolean(body.autoFollow));
  if (!player || room.status !== "guessing" || player.id !== room.activePlayerId) return json({ error: "Solo adivina el jugador activo" }, 400);
  const guess = String(body.guess || "").trim().replace(/\s+/g, " ").toLocaleLowerCase().slice(0, 40);
  if (!guess) return json({ error: "Escribe una respuesta" }, 400);
  const correct = normalizeMasterWordText(guess) === normalizeMasterWordText(room.word);
  if (correct) {
    finishMasterWordRound(room, "correct", guess);
  } else {
    room.currentGuessAttempts = Number(room.currentGuessAttempts || 0) + 1;
    room.roundGuesses = [...(room.roundGuesses || []), { guess, result: "wrong" }];
    if (room.currentGuessAttempts >= getMasterWordGuessLimit(room)) {
      finishMasterWordRound(room, "wrong", guess);
    } else {
      room.status = "reclue";
      room.retryClues = {};
      setMasterWordClueDeadline(room);
      setMasterWordEvent(room, { type: "guess-wrong", guess });
    }
  }
  room.updatedAt = Date.now();
  await saveMasterWordRoom(room, env);
  const responsePlayer = room.lastRoundResult?.activePlayerId === player.id
    ? player
    : resolveMasterWordTestViewPlayer(room, sessionPlayer, body.asPlayerId, Boolean(body.autoFollow));
  return json(masterWordRoomResponse(room, responsePlayer, sessionPlayer));
}

async function skipMasterWord(request, roomName, env) {
  const room = await loadMasterWordRoom(normalizeRoomKey(roomName), env);
  if (!room) return json({ error: "Room not found" }, 404);
  advanceMasterWordTimedState(room);
  const body = await request.json().catch(() => ({}));
  const sessionPlayer = authenticateMultiplayerPlayer(room, body);
  const player = resolveMasterWordTestViewPlayer(room, sessionPlayer, body.asPlayerId, Boolean(body.autoFollow));
  if (!player || room.status !== "guessing" || player.id !== room.activePlayerId) return json({ error: "Solo pasa el jugador activo" }, 400);
  finishMasterWordRound(room, "passed", "");
  room.updatedAt = Date.now();
  await saveMasterWordRoom(room, env);
  const responsePlayer = resolveMasterWordTestViewPlayer(room, sessionPlayer, body.asPlayerId, Boolean(body.autoFollow));
  return json(masterWordRoomResponse(room, responsePlayer, sessionPlayer));
}

async function leaveMasterWordRoom(request, roomName, env) {
  const key = normalizeRoomKey(roomName);
  const room = await loadMasterWordRoom(key, env);
  if (!room) return json({ ok: true });
  const player = authenticateMultiplayerPlayer(room, await request.json().catch(() => ({})));
  if (!isMasterWordHost(room, player)) return json({ error: "Only room creator can close room" }, 403);
  await env.LEADERBOARD_DB.prepare("DELETE FROM multiplayer_rooms WHERE room_key = ?").bind(masterWordStorageKey(key)).run();
  return json({ ok: true });
}

async function loadMasterWordRoom(key, env) {
  if (!key || !env.LEADERBOARD_DB) return null;
  const row = await env.LEADERBOARD_DB.prepare("SELECT state_json AS stateJson, updated_at AS updatedAt FROM multiplayer_rooms WHERE room_key = ?")
    .bind(masterWordStorageKey(key)).first();
  return row?.stateJson ? { ...JSON.parse(row.stateJson), _version: row.updatedAt } : null;
}

async function saveMasterWordRoom(room, env, create = false) {
  const storageKey = masterWordStorageKey(room.key);
  if (create) {
    const version = `${Date.now()}-${crypto.randomUUID()}`;
    await env.LEADERBOARD_DB.prepare("INSERT INTO multiplayer_rooms (room_key, state_json, updated_at) VALUES (?, ?, ?)")
      .bind(storageKey, masterWordRoomJson(room), version).run();
    room._version = version;
    return;
  }
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const version = `${Date.now()}-${crypto.randomUUID()}`;
    const previousVersion = room._version || "";
    const result = previousVersion
      ? await env.LEADERBOARD_DB.prepare("UPDATE multiplayer_rooms SET state_json = ?, updated_at = ? WHERE room_key = ? AND updated_at = ?")
        .bind(masterWordRoomJson(room), version, storageKey, previousVersion).run()
      : await env.LEADERBOARD_DB.prepare("UPDATE multiplayer_rooms SET state_json = ?, updated_at = ? WHERE room_key = ?")
        .bind(masterWordRoomJson(room), version, storageKey).run();
    if (result.meta?.changes) {
      room._version = version;
      delete room._touchOnly;
      delete room._actionRoundKey;
      delete room._removedPlayerIds;
      return;
    }
    const latest = await loadMasterWordRoom(room.key, env);
    if (!latest) throw new Error("Room not found");
    Object.assign(room, mergeMasterWordRooms(latest, room));
  }
  throw new Error("Room update conflict");
}

function masterWordStorageKey(key) {
  return `masterword:${key}`;
}

function masterWordRoomJson(room) {
  const stored = { ...room };
  delete stored._version;
  delete stored._touchOnly;
  delete stored._actionRoundKey;
  delete stored._removedPlayerIds;
  return JSON.stringify(stored);
}

function mergeMasterWordRooms(latest, incoming) {
  const removedIds = new Set(incoming._removedPlayerIds || []);
  if (incoming._touchOnly) {
    const merged = { ...latest };
    merged.players = mergeMasterWordPlayers(latest.players, incoming.players).filter((player) => !removedIds.has(player.id));
    merged._version = latest._version;
    return merged;
  }
  const staleAction = incoming._actionRoundKey && incoming._actionRoundKey !== masterWordRoundKey(latest);
  if (staleAction) return { ...latest, players: mergeMasterWordPlayers(latest.players, incoming.players).filter((player) => !removedIds.has(player.id)), _version: latest._version };
  const merged = { ...incoming, players: mergeMasterWordPlayers(latest.players, incoming.players).filter((player) => !removedIds.has(player.id)), _version: latest._version };
  if (incoming._actionRoundKey && ["clue", "reclue"].includes(latest.status) && incoming.status === latest.status) {
    const clueTarget = incoming.status === "reclue" ? "retryClues" : "clues";
    merged[clueTarget] = { ...(latest[clueTarget] || {}), ...(incoming[clueTarget] || {}) };
    if (areMasterWordCluesReady(merged)) {
      resolveMasterWordCluePhase(merged);
    }
  }
  merged._actionRoundKey = incoming._actionRoundKey;
  merged._removedPlayerIds = incoming._removedPlayerIds;
  return merged;
}

function mergeMasterWordPlayers(latestPlayers = [], incomingPlayers = []) {
  const players = new Map(latestPlayers.map((player) => [player.id, { ...player }]));
  incomingPlayers.forEach((player) => {
    const current = players.get(player.id);
    players.set(player.id, { ...(current || {}), ...player, lastSeen: Math.max(Number(current?.lastSeen || 0), Number(player.lastSeen || 0)) });
  });
  return [...players.values()].sort((a, b) => Number(a.seatNumber || 0) - Number(b.seatNumber || 0));
}

function masterWordRoundKey(room) {
  return `${room.status}:${room.roundIndex}:${room.activePlayerId}:${room.word}`;
}

function normalizeNewMasterWordRoom(value) {
  const key = normalizeRoomKey(value?.roomName);
  const roomName = String(value?.roomName || "").trim().replace(/\s+/g, " ").slice(0, 16);
  const identity = normalizeMasterWordIdentity(value);
  const testMode = Boolean(value?.testMode);
  const testBotCount = testMode ? Math.max(2, Math.min(MASTER_WORD_TEST_IDENTITIES.length, Math.floor(Number(value?.testBotCount) || 4))) : 0;
  const config = normalizeMasterWordConfig(testMode ? { ...(value?.config || value), playerLimit: testBotCount + 1 } : value?.config || value);
  if (!key || !roomName || !identity || !config) return null;
  const host = createMasterWordPlayer(identity, 1);
  const bots = MASTER_WORD_TEST_IDENTITIES.slice(0, testBotCount).map((bot, index) => createMasterWordPlayer({ ...bot, isTestPlayer: true }, index + 2));
  return {
    key,
    roomName,
    testMode,
    testBotCount,
    config,
    status: "lobby",
    hostId: host.id,
    activePlayerId: "",
    activeSeatIndex: -1,
    roundIndex: 0,
    opportunitiesUsed: 0,
    currentGuessAttempts: 0,
    roundGuesses: [],
    score: 0,
    word: "",
    usedWords: [],
    clues: {},
    retryClues: {},
    clueReview: null,
    clueDeadlineAt: 0,
    history: [],
    eventId: "",
    lastEvent: null,
    players: [host, ...bots],
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
}

function normalizeMasterWordConfig(value = {}) {
  const playerLimit = Math.floor(Number(value.playerLimit || 5));
  if (playerLimit < 3 || playerLimit > 7) return null;
  const roundMode = value.roundMode === "custom" ? "custom" : "standard";
  const maxRounds = roundMode === "custom"
    ? Math.max(1, Math.min(MASTER_WORDS.length, Math.floor(Number(value.maxRounds) || MASTER_WORD_MAX_ROUNDS)))
    : Math.min(MASTER_WORDS.length, playerLimit * 3);
  const attemptMode = value.attemptMode === "custom" ? "custom" : "standard";
  const guessLimit = attemptMode === "custom"
    ? Math.max(1, Math.min(5, Math.floor(Number(value.guessLimit) || 2)))
    : 2;
  const clueTimeLimit = Math.max(0, Math.min(300, Math.floor(Number(value.clueTimeLimit) || 0)));
  return { playerLimit, roundMode, maxRounds, attemptMode, guessLimit, clueTimeLimit };
}

function normalizeMasterWordIdentity(value) {
  const name = String(value?.playerName || "").trim().replace(/\s+/g, " ").slice(0, 16);
  const emoji = Array.from(String(value?.emoji || "").trim())[0] || "";
  return name && emoji ? { name, emoji } : null;
}

function createMasterWordPlayer(identity, seatNumber) {
  return { id: crypto.randomUUID(), token: crypto.randomUUID() + crypto.randomUUID(), ...identity, isTestPlayer: Boolean(identity.isTestPlayer), seatNumber, color: getMasterWordPlayerColor(seatNumber), lastSeen: Date.now() };
}

function getMasterWordPlayerColor(seatNumber) {
  return MASTER_WORD_PLAYER_COLORS[(Math.max(1, Number(seatNumber) || 1) - 1) % MASTER_WORD_PLAYER_COLORS.length];
}

function nextMasterWordSeatNumber(room) {
  return Math.max(0, ...room.players.map((player) => Number(player.seatNumber) || 0)) + 1;
}

function touchMasterWordRoom(room, playerId, token) {
  const timedChange = advanceMasterWordTimedState(room);
  const player = authenticateMultiplayerPlayer(room, { playerId, token });
  if (player) player.lastSeen = Date.now();
  room._touchOnly = !timedChange;
  room.updatedAt = Date.now();
  return player || null;
}

function resetMasterWordGame(room) {
  room.status = "lobby";
  room.activePlayerId = "";
  room.activeSeatIndex = -1;
  room.roundIndex = 0;
  room.opportunitiesUsed = 0;
  room.currentGuessAttempts = 0;
  room.roundGuesses = [];
  room.score = 0;
  room.word = "";
  room.usedWords = [];
  room.clues = {};
  room.retryClues = {};
  room.clueReview = null;
  room.clueDeadlineAt = 0;
  room.history = [];
  room.lastRoundResult = null;
  room.eventId = "";
  room.lastEvent = null;
}

function startMasterWordRound(room) {
  if (room.players.length < 3) return;
  const nextWord = getNextMasterWord(room);
  if (!nextWord || Number(room.opportunitiesUsed || 0) >= getMasterWordMaxRounds(room)) {
    finishMasterWordGame(room, { type: "finished" });
    return;
  }
  room.status = "clue";
  room.roundIndex = Number(room.roundIndex || 0) + 1;
  room.activeSeatIndex = (Number(room.activeSeatIndex ?? -1) + 1) % room.players.length;
  room.activePlayerId = room.players[room.activeSeatIndex]?.id || room.players[0]?.id || "";
  room.word = nextWord;
  room.usedWords = [...(room.usedWords || []), nextWord];
  room.clues = {};
  room.retryClues = {};
  room.clueReview = null;
  setMasterWordClueDeadline(room);
  room.currentGuessAttempts = 0;
  room.roundGuesses = [];
  setMasterWordEvent(room, { type: "round-start", activePlayerName: getMasterWordActivePlayer(room)?.name || "" });
}

function getNextMasterWord(room) {
  const used = new Set(room.usedWords || []);
  const available = MASTER_WORDS.filter((word) => !used.has(word));
  if (!available.length) return "";
  return available[Math.floor(Math.random() * available.length)];
}

function getMasterWordActivePlayer(room) {
  return room.players.find((player) => player.id === room.activePlayerId) || null;
}

function getMasterWordClueSlots(room) {
  return 1;
}

function areMasterWordCluesReady(room) {
  const clueSlots = getMasterWordClueSlots(room);
  const clueSource = room.status === "reclue" ? room.retryClues : room.clues;
  return room.players
    .filter((player) => player.id !== room.activePlayerId)
    .every((player) => (clueSource?.[player.id] || []).length === clueSlots);
}

function setMasterWordClueDeadline(room) {
  const seconds = Math.max(0, Math.min(300, Math.floor(Number(room.config?.clueTimeLimit) || 0)));
  room.clueDeadlineAt = seconds ? Date.now() + seconds * 1000 : 0;
}

function advanceMasterWordTimedState(room) {
  if (!["clue", "reclue"].includes(room.status) || !room.clueDeadlineAt || Date.now() < Number(room.clueDeadlineAt)) return false;
  resolveMasterWordCluePhase(room);
  room.updatedAt = Date.now();
  return true;
}

function resolveMasterWordCluePhase(room) {
  const retry = room.status === "reclue";
  if (retry) appendMasterWordRetryClue(room);
  else room.clueReview = reviewMasterWordClues(room);
  room.status = "guessing";
  room.clueDeadlineAt = 0;
  setMasterWordEvent(room, { type: retry ? "retry-clue-ready" : "clues-ready" });
}

function appendMasterWordRetryClue(room) {
  const entries = [];
  Object.entries(room.retryClues || {}).forEach(([playerId, clues]) => {
    const player = room.players.find((item) => item.id === playerId);
    (clues || []).forEach((text, index) => {
      if (getMasterWordInvalidReason(text, room.word)) return;
      entries.push({
        id: `retry:${room.roundIndex}:${room.currentGuessAttempts}:${playerId}:${index}`,
        text,
        normalized: normalizeMasterWordText(text),
        playerName: player?.name || "",
        emoji: player?.emoji || "",
        color: player?.color || getMasterWordPlayerColor(player?.seatNumber)
      });
    });
  });
  const counts = new Map();
  entries.forEach((entry) => counts.set(entry.normalized, (counts.get(entry.normalized) || 0) + 1));
  const selected = entries.sort((a, b) => (counts.get(b.normalized) || 0) - (counts.get(a.normalized) || 0))[0];
  if (!selected) return;
  const playerNames = [...new Set(entries.filter((entry) => entry.normalized === selected.normalized).map((entry) => entry.playerName).filter(Boolean))];
  room.clueReview = room.clueReview || { valid: [], removed: [], all: [] };
  room.clueReview.valid = [...(room.clueReview.valid || []), { ...selected, playerNames, votes: counts.get(selected.normalized) || 1, isRetry: true }];
}

function reviewMasterWordClues(room) {
  const entries = [];
  for (const [playerId, clues] of Object.entries(room.clues || {})) {
    const player = room.players.find((item) => item.id === playerId);
    (clues || []).forEach((text, index) => {
      entries.push({ id: `${playerId}:${index}`, playerId, playerName: player?.name || "", emoji: player?.emoji || "", color: player?.color || getMasterWordPlayerColor(player?.seatNumber), text, normalized: normalizeMasterWordText(text) });
    });
  }
  const counts = new Map();
  entries.forEach((entry) => counts.set(entry.normalized, (counts.get(entry.normalized) || 0) + 1));
  const reviewed = entries.map((entry) => {
    const invalidReason = getMasterWordInvalidReason(entry.text, room.word);
    const duplicate = counts.get(entry.normalized) > 1;
    return { ...entry, valid: !invalidReason && !duplicate, reason: invalidReason || (duplicate ? "duplicada" : "") };
  });
  const duplicates = [...counts.entries()]
    .filter(([, count]) => count >= 2)
    .map(([normalized, count]) => {
      const matching = entries.filter((entry) => entry.normalized === normalized);
      const playerNames = [...new Set(matching.map((entry) => entry.playerName).filter(Boolean))];
      return { id: `duplicate:${normalized}`, text: matching[0]?.text || "", count, playerNames };
    });
  return {
    valid: reviewed.filter((entry) => entry.valid).map(({ id, text, playerName, emoji, color }) => ({ id, text, playerName, emoji, color })),
    removed: reviewed.filter((entry) => !entry.valid).map(({ id, text, reason, playerName, emoji, color }) => ({ id, text, reason, playerName, emoji, color })),
    duplicates,
    all: reviewed
  };
}

function getMasterWordInvalidReason(clue, word) {
  const text = String(clue || "").trim();
  if (!text) return "vacia";
  if (/\s/.test(text)) return "varias palabras";
  const normalized = normalizeMasterWordText(text);
  const wordNormalized = normalizeMasterWordText(word);
  if (!normalized) return "vacia";
  if (!isMasterWordSingleToken(text)) return "solo letras o numeros";
  if (normalized === wordNormalized) return "palabra secreta";
  if (normalized.length >= 4 && wordNormalized.includes(normalized)) return "variante";
  if (wordNormalized.length >= 4 && normalized.includes(wordNormalized)) return "variante";
  if (levenshteinDistance(normalized, wordNormalized) <= 1) return "demasiado parecida";
  return "";
}

function finishMasterWordRound(room, result, guess) {
  const correct = result === "correct";
  const maxRounds = getMasterWordMaxRounds(room);
  const activePlayer = getMasterWordActivePlayer(room);
  const activePlayerName = activePlayer?.name || "";
  const duplicateClues = room.clueReview?.duplicates || [];
  room.opportunitiesUsed = Math.min(maxRounds, Number(room.opportunitiesUsed || 0) + 1);
  if (correct) room.score = Number(room.score || 0) + 1;
  room.lastRoundResult = {
    roundNumber: room.roundIndex,
    activePlayerId: activePlayer?.id || room.activePlayerId || "",
    activePlayerName,
    word: room.word,
    guess,
    result,
    score: room.score,
    maxRounds,
    duplicateClues
  };
  room.history = [...(room.history || []), {
    roundNumber: room.roundIndex,
    activePlayerId: room.activePlayerId,
    activePlayerName,
    word: room.word,
    guess,
    result,
    attempts: room.roundGuesses || [],
    score: room.score,
    validClues: room.clueReview?.valid || [],
    removedClues: room.clueReview?.removed || [],
    duplicateClues
  }];
  if (room.opportunitiesUsed >= maxRounds || room.usedWords.length >= MASTER_WORDS.length) {
    finishMasterWordGame(room, { type: result, guess });
    return;
  }
  startMasterWordRound(room);
}

function finishMasterWordGame(room, event) {
  room.status = "finished";
  room.activePlayerId = "";
  room.clues = {};
  room.retryClues = {};
  room.clueReview = null;
  room.clueDeadlineAt = 0;
  setMasterWordEvent(room, event || { type: "finished" });
}

function setMasterWordEvent(room, event) {
  room.eventId = crypto.randomUUID();
  room.lastEvent = event || {};
}

function getMasterWordMaxRounds(room) {
  return Math.max(1, Math.min(MASTER_WORDS.length, Math.floor(Number(room.config?.maxRounds) || MASTER_WORD_MAX_ROUNDS)));
}

function getMasterWordGuessLimit(room) {
  return Math.max(1, Math.min(5, Math.floor(Number(room.config?.guessLimit) || 2)));
}

function normalizeMasterWordClue(value) {
  return String(value || "").trim().toLocaleLowerCase().slice(0, 28);
}

function isMasterWordSingleToken(value) {
  return /^[\p{L}\p{N}]+$/u.test(String(value || ""));
}

function normalizeMasterWordText(value) {
  return String(value || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

function levenshteinDistance(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= b.length; j += 1) {
      current[j] = Math.min(
        current[j - 1] + 1,
        previous[j] + 1,
        previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
    previous.splice(0, previous.length, ...current);
  }
  return previous[b.length];
}

function isMasterWordHost(room, player) {
  return Boolean(player && player.id === (room.hostId || room.players[0]?.id));
}

function isMasterWordHostConnected(room) {
  const host = room.players.find((player) => player.id === (room.hostId || room.players[0]?.id));
  return Boolean(host && Date.now() - Number(host.lastSeen || room.createdAt) < 30_000);
}

function resolveMasterWordTestViewPlayer(room, sessionPlayer, requestedPlayerId = "", autoFollow = false) {
  if (!room?.testMode || !isMasterWordHost(room, sessionPlayer)) return sessionPlayer || null;
  if (autoFollow) {
    if (["clue", "reclue"].includes(room.status)) {
      const clueSource = room.status === "reclue" ? room.retryClues || {} : room.clues || {};
      return room.players.find((item) => item.id !== room.activePlayerId && !(clueSource[item.id] || []).length) || getMasterWordActivePlayer(room) || sessionPlayer;
    }
    if (room.status === "guessing") return getMasterWordActivePlayer(room) || sessionPlayer;
    return sessionPlayer;
  }
  return room.players.find((item) => item.id === requestedPlayerId) || sessionPlayer;
}

function masterWordRoomResponse(room, privatePlayer = null, sessionPlayer = privatePlayer) {
  const now = Date.now();
  const activePlayer = getMasterWordActivePlayer(room);
  const isActive = privatePlayer?.id === room.activePlayerId;
  const clueSlots = getMasterWordClueSlots(room);
  const clueReview = room.clueReview || { valid: [], removed: [], duplicates: [] };
  const showClues = ["reclue", "guessing", "finished"].includes(room.status);
  const clueSource = room.status === "reclue" ? room.retryClues || {} : room.clues || {};
  const maxRounds = getMasterWordMaxRounds(room);
  const guessLimit = getMasterWordGuessLimit(room);
  const guessAttempts = Number(room.currentGuessAttempts || 0);
  const lastRoundResult = room.lastRoundResult ? {
    ...room.lastRoundResult,
    duplicateClues: (privatePlayer?.id === room.lastRoundResult.activePlayerId || sessionPlayer?.id === room.lastRoundResult.activePlayerId) && ["correct", "wrong"].includes(room.lastRoundResult.result)
      ? room.lastRoundResult.duplicateClues || []
      : []
  } : null;
  return {
    roomName: room.roomName,
    testMode: Boolean(room.testMode),
    testBotCount: Number(room.testBotCount || 0),
    config: room.config,
    status: room.status,
    eventId: room.eventId || "",
    lastEvent: room.lastEvent || null,
    lastRoundResult,
    roundIndex: Number(room.roundIndex || 0),
    roundNumber: Math.min(Number(room.roundIndex || 0), maxRounds),
    maxRounds,
    opportunitiesUsed: Number(room.opportunitiesUsed || 0),
    guessLimit,
    guessAttempts,
    guessesRemaining: Math.max(0, guessLimit - guessAttempts),
    serverTime: now,
    clueDeadlineAt: Number(room.clueDeadlineAt || 0),
    clueSecondsRemaining: room.clueDeadlineAt ? Math.max(0, Math.ceil((Number(room.clueDeadlineAt) - now) / 1000)) : 0,
    score: Number(room.score || 0),
    activePlayerId: room.activePlayerId || "",
    activePlayerName: activePlayer?.name || "",
    clueSlots,
    cluesCast: Object.keys(clueSource).length,
    clueGivers: Math.max(0, room.players.length - 1),
    validClues: showClues ? clueReview.valid.map(({ id, text, playerName, playerNames, emoji, color, votes, isRetry }) => ({ id, text, playerName, playerNames, emoji, color, votes, isRetry })) : [],
    duplicateClues: showClues ? (clueReview.duplicates || []).map(({ id, count, playerNames }) => ({ id, count, playerNames })) : [],
    removedClues: showClues && !isActive ? clueReview.removed.filter((clue) => clue.reason !== "duplicada").map(({ id, text, reason, playerName, emoji, color }) => ({ id, text, reason, playerName, emoji, color })) : [],
    history: room.status === "finished" ? room.history || [] : (room.history || []).map(({ word, ...item }) => item),
    players: room.players.map((player) => ({
      id: player.id,
      name: player.name,
      emoji: player.emoji,
      color: player.color || getMasterWordPlayerColor(player.seatNumber),
      seatNumber: player.seatNumber,
      isTestPlayer: Boolean(player.isTestPlayer),
      connected: Boolean(player.isTestPlayer) || now - Number(player.lastSeen || room.createdAt) < 30_000,
      isActive: player.id === room.activePlayerId,
      hasSubmitted: (clueSource?.[player.id] || []).length === clueSlots
    })).sort((a, b) => a.seatNumber - b.seatNumber),
    player: privatePlayer ? {
      id: privatePlayer.id,
      token: sessionPlayer?.token,
      sessionPlayerId: sessionPlayer?.id || privatePlayer.id,
      viewingAs: privatePlayer.id !== sessionPlayer?.id,
      isTestPlayer: Boolean(privatePlayer.isTestPlayer),
      isHost: isMasterWordHost(room, sessionPlayer),
      isActive,
      clueSlots,
      color: privatePlayer.color || getMasterWordPlayerColor(privatePlayer.seatNumber),
      hasSubmitted: (clueSource?.[privatePlayer.id] || []).length === clueSlots,
      submittedClues: (clueSource?.[privatePlayer.id] || []).map((text) => ({ text })),
      word: !isActive && ["clue", "reclue", "guessing", "finished"].includes(room.status) ? room.word : "",
      canClue: ["clue", "reclue"].includes(room.status) && !isActive && (clueSource?.[privatePlayer.id] || []).length !== clueSlots,
      canGuess: room.status === "guessing" && isActive
    } : undefined,
    test: room.testMode && isMasterWordHost(room, sessionPlayer) ? { enabled: true, viewPlayerId: privatePlayer?.id || sessionPlayer?.id || "", word: room.word || "" } : null
  };
}

const RESISTANCE_RULES = {
  5: { spies: 2, teams: [2, 3, 2, 3, 3] },
  6: { spies: 2, teams: [2, 3, 4, 3, 4] },
  7: { spies: 3, teams: [2, 3, 3, 4, 4] },
  8: { spies: 3, teams: [3, 4, 4, 5, 5] },
  9: { spies: 3, teams: [3, 4, 4, 5, 5] },
  10: { spies: 4, teams: [3, 4, 4, 5, 5] }
};

const RESISTANCE_TEST_IDENTITIES = [
  { name: "Bot Ámbar", emoji: "🟠" },
  { name: "Bot Niebla", emoji: "🌫️" },
  { name: "Bot Faro", emoji: "🔦" },
  { name: "Bot Cuervo", emoji: "🐦" },
  { name: "Bot Acero", emoji: "🛡️" },
  { name: "Bot Sombra", emoji: "🌑" },
  { name: "Bot Clave", emoji: "🔑" },
  { name: "Bot Lince", emoji: "🐾" },
  { name: "Bot Daga", emoji: "🗡️" }
];

async function createResistanceRoom(request, env) {
  if (!env.LEADERBOARD_DB) return json({ error: "Room storage is not configured" }, 503);
  const room = normalizeNewResistanceRoom(await request.json().catch(() => ({})));
  if (!room) return json({ error: "Invalid room, player, or Resistance settings" }, 400);
  const existing = await loadResistanceRoom(room.key, env);
  if (existing && isResistanceHostConnected(existing)) return json({ error: "Room name is already in use" }, 409);
  if (existing) await env.LEADERBOARD_DB.prepare("DELETE FROM multiplayer_rooms WHERE room_key = ?").bind(resistanceStorageKey(room.key)).run();
  await saveResistanceRoom(room, env, true);
  return json(resistanceRoomResponse(room, room.players[0], room.players[0]), 201);
}

async function joinResistanceRoom(request, roomName, env) {
  const room = await loadResistanceRoom(normalizeRoomKey(roomName), env);
  if (!room) return json({ error: "Room not found" }, 404);
  const identity = normalizeResistanceIdentity(await request.json().catch(() => ({})));
  if (!identity) return json({ error: "Invalid player details" }, 400);
  const existingPlayer = room.players.find((player) => player.name === identity.name);
  if (existingPlayer) {
    if (existingPlayer.isTestPlayer) return json({ error: "Cannot join as a test bot" }, 409);
    existingPlayer.token = crypto.randomUUID() + crypto.randomUUID();
    existingPlayer.emoji = identity.emoji;
    existingPlayer.lastSeen = Date.now();
    room.updatedAt = Date.now();
    await saveResistanceRoom(room, env);
    return json(resistanceRoomResponse(room, existingPlayer), 200);
  }
  if (room.status !== "lobby") return json({ error: "Game already started" }, 409);
  if (room.players.length >= Number(room.config.playerLimit)) return json({ error: "Room is full" }, 409);
  const player = createResistancePlayer(identity, nextResistanceSeatNumber(room));
  room.players.push(player);
  if (room.players.length === Number(room.config.playerLimit)) assignResistanceRoles(room);
  room.updatedAt = Date.now();
  await saveResistanceRoom(room, env);
  return json(resistanceRoomResponse(room, player), 201);
}

async function getResistanceRoom(roomName, request, env) {
  const room = await loadResistanceRoom(normalizeRoomKey(roomName), env);
  if (!room) return json({ error: "Room not found" }, 404);
  const url = new URL(request.url);
  const sessionPlayer = touchResistanceRoom(room, url.searchParams.get("playerId"), url.searchParams.get("token"));
  await saveResistanceRoom(room, env);
  const viewPlayer = resolveResistanceTestViewPlayer(room, sessionPlayer, url.searchParams.get("viewPlayerId"), url.searchParams.get("autoFollow") === "1");
  return json(resistanceRoomResponse(room, viewPlayer, sessionPlayer));
}

async function startResistanceGame(request, roomName, env) {
  const room = await loadResistanceRoom(normalizeRoomKey(roomName), env);
  if (!room) return json({ error: "Room not found" }, 404);
  const body = await request.json().catch(() => ({}));
  const player = authenticateMultiplayerPlayer(room, body);
  if (!isResistanceHost(room, player)) return json({ error: "Only host can start" }, 403);
  if (room.status !== "lobby") return json({ error: "Game already started" }, 409);
  if (room.players.length !== Number(room.config.playerLimit)) return json({ error: "Wait for all players before starting" }, 409);
  assignResistanceRoles(room);
  await saveResistanceRoom(room, env);
  const viewPlayer = resolveResistanceTestViewPlayer(room, player, body.asPlayerId, Boolean(body.autoFollow));
  return json(resistanceRoomResponse(room, viewPlayer, player));
}

async function restartResistanceGame(request, roomName, env) {
  const room = await loadResistanceRoom(normalizeRoomKey(roomName), env);
  if (!room) return json({ error: "Room not found" }, 404);
  const body = await request.json().catch(() => ({}));
  const player = authenticateMultiplayerPlayer(room, body);
  if (!isResistanceHost(room, player)) return json({ error: "Only host can restart" }, 403);
  assignResistanceRoles(room);
  room.updatedAt = Date.now();
  await saveResistanceRoom(room, env);
  const viewPlayer = resolveResistanceTestViewPlayer(room, player, body.asPlayerId, Boolean(body.autoFollow));
  return json(resistanceRoomResponse(room, viewPlayer, player));
}

async function kickResistancePlayer(request, roomName, env) {
  const room = await loadResistanceRoom(normalizeRoomKey(roomName), env);
  if (!room) return json({ error: "Room not found" }, 404);
  const body = await request.json().catch(() => ({}));
  const player = authenticateMultiplayerPlayer(room, body);
  const hostId = room.hostId || room.players[0]?.id;
  if (!isResistanceHost(room, player)) return json({ error: "Only host can kick players" }, 403);
  if (room.testMode) return json({ error: "Test bots cannot be kicked" }, 409);
  if (room.status !== "lobby") return json({ error: "Players can only be kicked before the game starts" }, 409);
  const targetId = String(body.targetPlayerId || "");
  if (!targetId || targetId === hostId) return json({ error: "Invalid player to kick" }, 400);
  const before = room.players.length;
  room.players = room.players.filter((item) => item.id !== targetId);
  if (room.players.length === before) return json({ error: "Player not found" }, 404);
  room._removedPlayerIds = [targetId];
  room.updatedAt = Date.now();
  await saveResistanceRoom(room, env);
  return json(resistanceRoomResponse(room, player));
}

async function proposeResistanceTeam(request, roomName, env) {
  const room = await loadResistanceRoom(normalizeRoomKey(roomName), env);
  if (!room) return json({ error: "Room not found" }, 404);
  const body = await request.json().catch(() => ({}));
  const sessionPlayer = authenticateMultiplayerPlayer(room, body);
  const player = resolveResistanceTestViewPlayer(room, sessionPlayer, body.asPlayerId);
  if (!player || room.status !== "team" || player.id !== getResistanceLeader(room)?.id) return json({ error: "Only current leader can propose" }, 403);
  const teamIds = Array.isArray(body.teamIds) ? [...new Set(body.teamIds.map(String))] : [];
  const teamSize = getResistanceTeamSize(room);
  const validIds = new Set(room.players.map((item) => item.id));
  if (teamIds.length !== teamSize || teamIds.some((id) => !validIds.has(id))) return json({ error: `Select exactly ${teamSize} players` }, 400);
  room.currentTeam = teamIds;
  room.teamVotes = {};
  room.missionVotes = {};
  room.status = "voting";
  room.eventId = crypto.randomUUID();
  room.lastEvent = { type: "team-proposed", leaderName: player.name, teamNames: teamIds.map((id) => room.players.find((item) => item.id === id)?.name).filter(Boolean) };
  player.lastSeen = Date.now();
  room.updatedAt = Date.now();
  await saveResistanceRoom(room, env);
  const viewPlayer = resolveResistanceTestViewPlayer(room, sessionPlayer, body.asPlayerId, Boolean(body.autoFollow));
  return json(resistanceRoomResponse(room, viewPlayer, sessionPlayer));
}

async function voteResistanceTeam(request, roomName, env) {
  const room = await loadResistanceRoom(normalizeRoomKey(roomName), env);
  if (!room) return json({ error: "Room not found" }, 404);
  const body = await request.json().catch(() => ({}));
  const sessionPlayer = authenticateMultiplayerPlayer(room, body);
  const player = resolveResistanceTestViewPlayer(room, sessionPlayer, body.asPlayerId);
  if (!player || room.status !== "voting") return json({ error: "Invalid team vote" }, 400);
  room._voteRoundKey = resistanceRoundKey(room, "team");
  room.teamVotes = { ...(room.teamVotes || {}), [player.id]: Boolean(body.approve) };
  player.lastSeen = Date.now();
  resolveResistanceTeamVotes(room);
  room.updatedAt = Date.now();
  await saveResistanceRoom(room, env);
  const viewPlayer = resolveResistanceTestViewPlayer(room, sessionPlayer, body.asPlayerId, Boolean(body.autoFollow));
  return json(resistanceRoomResponse(room, viewPlayer, sessionPlayer));
}

async function voteResistanceMission(request, roomName, env) {
  const room = await loadResistanceRoom(normalizeRoomKey(roomName), env);
  if (!room) return json({ error: "Room not found" }, 404);
  const body = await request.json().catch(() => ({}));
  const sessionPlayer = authenticateMultiplayerPlayer(room, body);
  const player = resolveResistanceTestViewPlayer(room, sessionPlayer, body.asPlayerId);
  if (!player || room.status !== "mission" || !room.currentTeam?.includes(player.id)) return json({ error: "Only mission team can act" }, 400);
  const sabotage = player.role === "spy" && Boolean(body.sabotage);
  room._voteRoundKey = resistanceRoundKey(room, "mission");
  room.missionVotes = { ...(room.missionVotes || {}), [player.id]: sabotage };
  player.lastSeen = Date.now();
  resolveResistanceMissionVotes(room);
  room.updatedAt = Date.now();
  await saveResistanceRoom(room, env);
  const viewPlayer = resolveResistanceTestViewPlayer(room, sessionPlayer, body.asPlayerId, Boolean(body.autoFollow));
  return json(resistanceRoomResponse(room, viewPlayer, sessionPlayer));
}

async function leaveResistanceRoom(request, roomName, env) {
  const key = normalizeRoomKey(roomName);
  const room = await loadResistanceRoom(key, env);
  if (!room) return json({ ok: true });
  const player = authenticateMultiplayerPlayer(room, await request.json().catch(() => ({})));
  if (!isResistanceHost(room, player)) return json({ error: "Only room creator can close room" }, 403);
  await env.LEADERBOARD_DB.prepare("DELETE FROM multiplayer_rooms WHERE room_key = ?").bind(resistanceStorageKey(key)).run();
  return json({ ok: true });
}

async function loadResistanceRoom(key, env) {
  if (!key || !env.LEADERBOARD_DB) return null;
  const row = await env.LEADERBOARD_DB.prepare("SELECT state_json AS stateJson, updated_at AS updatedAt FROM multiplayer_rooms WHERE room_key = ?")
    .bind(resistanceStorageKey(key)).first();
  return row?.stateJson ? { ...JSON.parse(row.stateJson), _version: row.updatedAt } : null;
}

async function saveResistanceRoom(room, env, create = false) {
  const storageKey = resistanceStorageKey(room.key);
  if (create) {
    const version = `${Date.now()}-${crypto.randomUUID()}`;
    await env.LEADERBOARD_DB.prepare("INSERT INTO multiplayer_rooms (room_key, state_json, updated_at) VALUES (?, ?, ?)")
      .bind(storageKey, resistanceRoomJson(room), version).run();
    room._version = version;
    return;
  }
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const version = `${Date.now()}-${crypto.randomUUID()}`;
    const previousVersion = room._version || "";
    const result = previousVersion
      ? await env.LEADERBOARD_DB.prepare("UPDATE multiplayer_rooms SET state_json = ?, updated_at = ? WHERE room_key = ? AND updated_at = ?")
        .bind(resistanceRoomJson(room), version, storageKey, previousVersion).run()
      : await env.LEADERBOARD_DB.prepare("UPDATE multiplayer_rooms SET state_json = ?, updated_at = ? WHERE room_key = ?")
        .bind(resistanceRoomJson(room), version, storageKey).run();
    if (result.meta?.changes) {
      room._version = version;
      delete room._removedPlayerIds;
      delete room._touchOnly;
      delete room._voteRoundKey;
      return;
    }
    const latest = await loadResistanceRoom(room.key, env);
    if (!latest) throw new Error("Room not found");
    Object.assign(room, mergeResistanceRooms(latest, room));
  }
  throw new Error("Room update conflict");
}

function resistanceStorageKey(key) {
  return `resistance:${key}`;
}

function resistanceRoomJson(room) {
  const stored = { ...room };
  delete stored._version;
  delete stored._removedPlayerIds;
  delete stored._touchOnly;
  delete stored._voteRoundKey;
  return JSON.stringify(stored);
}

function normalizeNewResistanceRoom(value) {
  const key = normalizeRoomKey(value?.roomName);
  const roomName = String(value?.roomName || "").trim().replace(/\s+/g, " ").slice(0, 16);
  const identity = normalizeResistanceIdentity(value);
  const testMode = Boolean(value?.testMode);
  const testBotCount = testMode ? Math.max(4, Math.min(RESISTANCE_TEST_IDENTITIES.length, Math.floor(Number(value?.testBotCount) || 4))) : 0;
  const playerLimit = testMode ? testBotCount + 1 : Math.floor(Number(value?.config?.playerLimit || value?.playerLimit));
  if (!key || !roomName || !identity || !RESISTANCE_RULES[playerLimit]) return null;
  const host = createResistancePlayer(identity, 1);
  return {
    key,
    roomName,
    testMode,
    testBotCount,
    config: { playerLimit },
    status: "lobby",
    hostId: host.id,
    leaderIndex: 0,
    missionIndex: 0,
    rejectCount: 0,
    currentTeam: [],
    teamVotes: {},
    missionVotes: {},
    missionResults: [],
    winner: "",
    eventId: "",
    lastEvent: null,
    players: testMode
      ? [host, ...RESISTANCE_TEST_IDENTITIES.slice(0, testBotCount).map((bot, index) => createResistancePlayer({ ...bot, isTestPlayer: true }, index + 2))]
      : [host],
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
}

function normalizeResistanceIdentity(value) {
  const name = String(value?.playerName || "").trim().replace(/\s+/g, " ").slice(0, 16);
  const emoji = Array.from(String(value?.emoji || "").trim())[0] || "";
  return name && emoji ? { name, emoji } : null;
}

function createResistancePlayer(identity, seatNumber) {
  return { id: crypto.randomUUID(), token: crypto.randomUUID() + crypto.randomUUID(), ...identity, seatNumber, role: "", lastSeen: Date.now() };
}

function nextResistanceSeatNumber(room) {
  return Math.max(0, ...room.players.map((player) => Number(player.seatNumber) || 0)) + 1;
}

function touchResistanceRoom(room, playerId, token) {
  const player = authenticateMultiplayerPlayer(room, { playerId, token });
  if (player) player.lastSeen = Date.now();
  room._touchOnly = true;
  room.updatedAt = Date.now();
  return player || null;
}

function assignResistanceRoles(room) {
  const shuffledIds = shuffleimpostorItems(room.players.map((player) => player.id));
  const spyIds = new Set(shuffledIds.slice(0, getResistanceRules(room).spies));
  const leader = shuffleimpostorItems(room.players)[0] || room.players[0];
  room.players.forEach((player) => {
    player.role = spyIds.has(player.id) ? "spy" : "resistance";
    delete player.won;
  });
  room.leaderIndex = Math.max(0, room.players.findIndex((player) => player.id === leader?.id));
  room.missionIndex = 0;
  room.rejectCount = 0;
  room.currentTeam = [];
  room.teamVotes = {};
  room.missionVotes = {};
  room.missionResults = [];
  room.winner = "";
  room.status = "team";
  setResistanceEvent(room, { type: "start", leaderName: getResistanceLeader(room)?.name || "" });
}

function resolveResistanceTeamVotes(room) {
  if (room.players.some((player) => room.teamVotes?.[player.id] === undefined)) return;
  const approvals = Object.values(room.teamVotes || {}).filter(Boolean).length;
  const rejected = room.players.length - approvals;
  if (approvals > room.players.length / 2) {
    room.status = "mission";
    room.missionVotes = {};
    setResistanceEvent(room, { type: "team-approved", approvals, rejected, teamNames: getResistanceTeamNames(room) });
    return;
  }
  room.rejectCount = Number(room.rejectCount || 0) + 1;
  room.currentTeam = [];
  room.teamVotes = {};
  room.missionVotes = {};
  if (room.rejectCount >= 5) {
    finishResistanceGame(room, "spies", { type: "five-rejections", approvals, rejected });
    return;
  }
  advanceResistanceLeader(room);
  room.status = "team";
  setResistanceEvent(room, { type: "team-rejected", approvals, rejected, leaderName: getResistanceLeader(room)?.name || "" });
}

function resolveResistanceMissionVotes(room) {
  if ((room.currentTeam || []).some((playerId) => room.missionVotes?.[playerId] === undefined)) return;
  const missionVotes = { ...(room.missionVotes || {}) };
  const sabotages = Object.values(missionVotes).filter(Boolean).length;
  const successes = Object.values(missionVotes).filter((value) => !value).length;
  const requiredFails = getResistanceFailsRequired(room);
  const failed = sabotages >= requiredFails;
  room.missionResults.push({
    missionNumber: Number(room.missionIndex || 0) + 1,
    failed,
    successes,
    sabotages,
    requiredFails,
    teamIds: [...(room.currentTeam || [])],
    teamVotes: { ...(room.teamVotes || {}) }
  });
  const failedMissions = room.missionResults.filter((mission) => mission.failed).length;
  const successfulMissions = room.missionResults.length - failedMissions;
  const event = { type: failed ? "mission-failed" : "mission-succeeded", sabotages, requiredFails, missionNumber: room.missionIndex + 1 };
  if (successfulMissions >= 3) {
    finishResistanceGame(room, "resistance", event);
    return;
  }
  if (failedMissions >= 3) {
    finishResistanceGame(room, "spies", event);
    return;
  }
  room.missionIndex += 1;
  room.rejectCount = 0;
  room.currentTeam = [];
  room.teamVotes = {};
  room.missionVotes = {};
  advanceResistanceLeader(room);
  room.status = "team";
  setResistanceEvent(room, { ...event, nextLeaderName: getResistanceLeader(room)?.name || "" });
}

function finishResistanceGame(room, winner, event) {
  room.status = "finished";
  room.winner = winner;
  room.currentTeam = [];
  room.teamVotes = {};
  room.missionVotes = {};
  room.players.forEach((player) => { player.won = winner === "spies" ? player.role === "spy" : player.role === "resistance"; });
  setResistanceEvent(room, event || { type: "finished" });
}

function setResistanceEvent(room, event) {
  room.eventId = crypto.randomUUID();
  room.lastEvent = event || {};
}

function advanceResistanceLeader(room) {
  room.leaderIndex = (Number(room.leaderIndex || 0) + 1) % Math.max(1, room.players.length);
}

function getResistanceRules(room) {
  return RESISTANCE_RULES[Number(room.config?.playerLimit) || room.players.length] || RESISTANCE_RULES[5];
}

function getResistanceTeamSize(room) {
  return getResistanceRules(room).teams[Math.max(0, Math.min(4, Number(room.missionIndex || 0)))] || 2;
}

function getResistanceFailsRequired(room) {
  return Number(room.config?.playerLimit || room.players.length) >= 7 && Number(room.missionIndex || 0) === 3 ? 2 : 1;
}

function getResistanceLeader(room) {
  return room.players[Number(room.leaderIndex || 0) % Math.max(1, room.players.length)] || room.players[0] || null;
}

function getResistanceTeamNames(room) {
  return (room.currentTeam || []).map((id) => room.players.find((player) => player.id === id)?.name).filter(Boolean);
}

function isResistanceHost(room, player) {
  return Boolean(player && player.id === (room.hostId || room.players[0]?.id));
}

function resolveResistanceTestViewPlayer(room, sessionPlayer, requestedPlayerId = "", autoFollow = false) {
  if (!room?.testMode || !isResistanceHost(room, sessionPlayer)) return sessionPlayer || null;
  const requested = room.players.find((player) => player.id === String(requestedPlayerId || ""));
  if (autoFollow) {
    if (room.status === "team") return getResistanceLeader(room) || requested || sessionPlayer;
    if (room.status === "voting") return room.players.find((player) => room.teamVotes?.[player.id] === undefined) || requested || sessionPlayer;
    if (room.status === "mission") return room.players.find((player) => room.currentTeam?.includes(player.id) && room.missionVotes?.[player.id] === undefined) || requested || sessionPlayer;
  }
  return requested || sessionPlayer || null;
}

function isResistanceHostConnected(room) {
  const host = room.players.find((player) => player.id === (room.hostId || room.players[0]?.id));
  return Boolean(host && Date.now() - Number(host.lastSeen || room.createdAt) < 30_000);
}

function resistanceRoundKey(room, kind) {
  return `${kind}:${room.status}:${room.missionIndex}:${room.rejectCount}:${(room.currentTeam || []).join(",")}`;
}

function mergeResistanceRooms(latest, incoming) {
  const removedIds = new Set(incoming._removedPlayerIds || []);
  const staleVote = incoming._voteRoundKey && incoming._voteRoundKey !== resistanceRoundKey(latest, incoming._voteRoundKey.split(":")[0]);
  const merged = incoming._touchOnly || staleVote ? { ...latest } : { ...incoming };
  const players = new Map();
  for (const player of latest.players || []) {
    if (!removedIds.has(player.id)) players.set(player.id, { ...player });
  }
  for (const player of incoming.players || []) {
    if (removedIds.has(player.id)) continue;
    const current = players.get(player.id);
    if ((incoming._touchOnly || staleVote) && current) {
      players.set(player.id, { ...current, lastSeen: Math.max(Number(current.lastSeen || 0), Number(player.lastSeen || 0)) });
      continue;
    }
    players.set(player.id, { ...(current || {}), ...player, lastSeen: Math.max(Number(current?.lastSeen || 0), Number(player.lastSeen || 0)) });
  }
  merged.players = [...players.values()].sort((a, b) => Number(a.seatNumber || 0) - Number(b.seatNumber || 0));
  if (!incoming._touchOnly && !staleVote && latest.status === incoming.status && latest.missionIndex === incoming.missionIndex) {
    if (incoming.status === "voting") {
      merged.teamVotes = { ...(latest.teamVotes || {}), ...(incoming.teamVotes || {}) };
      resolveResistanceTeamVotes(merged);
    } else if (incoming.status === "mission") {
      merged.missionVotes = { ...(latest.missionVotes || {}), ...(incoming.missionVotes || {}) };
      resolveResistanceMissionVotes(merged);
    }
  }
  merged._version = latest._version;
  merged._removedPlayerIds = incoming._removedPlayerIds;
  merged._touchOnly = incoming._touchOnly;
  merged._voteRoundKey = incoming._voteRoundKey;
  return merged;
}

function resistanceRoomResponse(room, privatePlayer = null, sessionPlayer = privatePlayer) {
  const now = Date.now();
  const revealAll = room.status === "finished";
  const revealAllRoles = revealAll || Boolean(room.testMode && isResistanceHost(room, sessionPlayer));
  const leader = getResistanceLeader(room);
  const spyNames = privatePlayer?.role === "spy" || revealAll
    ? room.players.filter((player) => player.role === "spy").map((player) => player.name)
    : [];
  return {
    roomName: room.roomName,
    testMode: Boolean(room.testMode),
    config: room.config,
    status: room.status,
    eventId: room.eventId || "",
    lastEvent: room.lastEvent || null,
    missionIndex: Number(room.missionIndex || 0),
    missionNumber: Number(room.missionIndex || 0) + 1,
    missionResults: room.missionResults || [],
    teamSize: getResistanceTeamSize(room),
    failsRequired: getResistanceFailsRequired(room),
    rejectCount: Number(room.rejectCount || 0),
    leaderId: leader?.id || "",
    leaderName: leader?.name || "",
    currentTeam: room.currentTeam || [],
    teamVotesCast: Object.keys(room.teamVotes || {}).length,
    missionVotesCast: Object.keys(room.missionVotes || {}).length,
    teamVoteDetails: room.status === "voting" ? Object.entries(room.teamVotes || {}).map(([voterId, approve]) => {
      const voter = room.players.find((player) => player.id === voterId);
      return voter ? { voterId, voterName: voter.name, approve: Boolean(approve) } : null;
    }).filter(Boolean) : [],
    missionVoters: room.status === "mission" ? Object.keys(room.missionVotes || {}).map((voterId) => {
      const voter = room.players.find((player) => player.id === voterId);
      return voter ? { voterId, voterName: voter.name } : null;
    }).filter(Boolean) : [],
    winner: room.winner || "",
    players: room.players.map((player) => ({
      id: player.id,
      name: player.name,
      emoji: player.emoji,
      seatNumber: player.seatNumber,
      connected: Boolean(player.isTestPlayer) || now - Number(player.lastSeen || room.createdAt) < 30_000,
      isTestPlayer: Boolean(player.isTestPlayer),
      isLeader: player.id === leader?.id,
      onTeam: (room.currentTeam || []).includes(player.id),
      hasTeamVoted: room.teamVotes?.[player.id] !== undefined,
      hasMissionVoted: room.missionVotes?.[player.id] !== undefined,
      role: revealAllRoles ? player.role : "",
      won: revealAll ? Boolean(player.won) : undefined
    })).sort((a, b) => a.seatNumber - b.seatNumber),
    player: privatePlayer ? {
      id: privatePlayer.id,
      sessionPlayerId: sessionPlayer?.id || privatePlayer.id,
      token: sessionPlayer?.token || privatePlayer.token,
      isHost: isResistanceHost(room, sessionPlayer),
      viewingAs: privatePlayer.id !== sessionPlayer?.id,
      role: privatePlayer.role,
      spyNames,
      isLeader: privatePlayer.id === leader?.id,
      onTeam: (room.currentTeam || []).includes(privatePlayer.id),
      hasTeamVoted: room.teamVotes?.[privatePlayer.id] !== undefined,
      hasMissionVoted: room.missionVotes?.[privatePlayer.id] !== undefined,
      won: revealAll ? Boolean(privatePlayer.won) : undefined
    } : undefined,
    test: room.testMode && isResistanceHost(room, sessionPlayer) ? { enabled: true, viewPlayerId: privatePlayer?.id || sessionPlayer?.id || "" } : null
  };
}

async function loadCustomGamePlaylist(request, env) {
  try {
    const body = await request.json().catch(() => ({}));
    const input = String(body.input || "").trim();
    const url = new URL(input);
    const host = url.hostname.replace(/^www\./, "");
    if (!["youtube.com", "music.youtube.com", "m.youtube.com"].includes(host)) {
      return json({ error: "Add a public YouTube playlist URL" }, 400);
    }
    const playlistId = url.searchParams.get("list");
    if (!playlistId) return json({ error: "Add a public YouTube playlist URL" }, 400);
    const videos = await readYouTubePlaylistVideos(playlistId, () => {}, env);
    const songs = uniqueSongs(videos.map((video) =>
      songFromVideo(video.videoId, video.title, "Custom playlist", "", video.thumbnail, video.durationSeconds)
    ));
    if (!songs.length) return json({ error: "Playlist is empty, private, or unavailable" }, 404);
    return json({
      group: { id: "custom", name: "Custom playlist", image: songs[0]?.thumbnail || "" },
      channel: "Custom playlist",
      source: "youtube-playlist",
      songs
    });
  } catch (error) {
    return json({ error: friendlyError(error) }, 400);
  }
}

function cacheSongGroup(group, songs, source, ttl) {
  const payload = {
    group: {
      id: group.id,
      name: group.name,
      handle: group.handle || "",
      channelId: group.channelId || "",
      playlistId: group.playlistId || "",
      image: group.image,
      url: getArtistUrl(group)
    },
    channel: group.name,
    source,
    songs: prepareArtistSongs(group, songs)
  };
  songGroupCache.set(group.id, { expiresAt: Date.now() + ttl, payload });
  return payload;
}

function getArtistUrl(group) {
  if (group.handle) return `https://www.youtube.com/@${group.handle}`;
  if (group.playlistId) return `https://www.youtube.com/playlist?list=${group.playlistId}`;
  return "";
}

function getLockedSnapshotSongs(group) {
  if (!group.locked) return [];
  const snapshot = LOCKED_SONG_SNAPSHOTS[group.id];
  if (!snapshot?.length) return group.fallbackSongs || [];
  return snapshot.map(([videoId, rawTitle, durationSeconds = 0]) =>
    songFromVideo(videoId, rawTitle, group.name, "", "", durationSeconds)
  );
}

async function readArtistPlaylist(group, env) {
  if (!group.playlistId) return { songs: [] };
  const videos = await readYouTubePlaylistVideos(group.playlistId, () => {}, env);
  return {
    songs: videos.map((video) => songFromVideo(video.videoId, cleanAlbumTitle(video.title, group.name), group.name, "", video.thumbnail, video.durationSeconds))
  };
}

async function readChannelVideosPage(group) {
  if (!group.handle) return { songs: [] };
  const html = await fetchText(`https://www.youtube.com/@${encodeURIComponent(group.handle)}/videos`);
  const data = extractInitialData(html);
  const videos = [];
  collectYouTubeRenderers(data, "videoRenderer", videos);
  const config = extractInnertubeConfig(html);
  const seenTokens = new Set();
  let token = findNextContinuationToken(data, seenTokens);

  for (let page = 0; token && page < 30 && videos.length < 900; page += 1) {
    try {
      const continuation = await readYouTubeContinuation(token, config);
      collectYouTubeRenderers(continuation, "videoRenderer", videos);
      token = findNextContinuationToken(continuation, seenTokens);
    } catch {
      break;
    }
  }

  return {
    songs: uniqueVideos(videos).map((video) => songFromVideo(video.videoId, video.title, group.name, "", video.thumbnail, video.durationSeconds))
  };
}

async function readYouTubeContinuation(token, config) {
  if (!config.apiKey || !config.clientVersion) return {};
  const url = new URL("https://www.youtube.com/youtubei/v1/browse");
  url.searchParams.set("key", config.apiKey);
  return fetchJson(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      context: {
        client: {
          clientName: "WEB",
          clientVersion: config.clientVersion,
          hl: "en",
          gl: "US"
        }
      },
      continuation: token
    })
  });
}

function extractInnertubeConfig(html) {
  return {
    apiKey: readJsonStringConfig(html, "INNERTUBE_API_KEY"),
    clientVersion: readJsonStringConfig(html, "INNERTUBE_CLIENT_VERSION")
  };
}

function readJsonStringConfig(text, key) {
  const match = String(text).match(new RegExp(`"${key}"\\s*:\\s*"([^"]+)"`));
  return match?.[1] || "";
}

function findNextContinuationToken(value, seenTokens) {
  const tokens = [];
  collectContinuationTokens(value, tokens);
  const token = tokens.find((item) => !seenTokens.has(item));
  if (token) seenTokens.add(token);
  return token || "";
}

function collectContinuationTokens(value, out) {
  if (!value || typeof value !== "object") return;
  const token = value.continuationCommand?.token;
  if (token) out.push(token);
  for (const child of Object.values(value)) {
    if (Array.isArray(child)) {
      for (const item of child) collectContinuationTokens(item, out);
    } else if (child && typeof child === "object") {
      collectContinuationTokens(child, out);
    }
  }
}

function prepareArtistSongs(group, songs) {
  const filtered = uniqueSongs(songs).filter((song) => shouldKeepArtistSong(group, song));
  if (group.preserveSongOrder) return filtered;
  return dedupeArtistSongs(group, filtered);
}

function shouldKeepArtistSong(group, song) {
  if (group.excludeVideoIds?.includes(song.videoId)) return false;
  if (!["skrillex", "daftpunk"].includes(group.id)) return true;
  const text = normalizeSongText(`${song.rawTitle} ${song.answer} ${song.title}`);
  const duration = Number(song.durationSeconds || 0);
  if (duration && duration < 70) return false;
  if (duration && duration > 12 * 60) return false;
  const words = ` ${text} `;
  const blocked = [
    " remix ", " remixes ", " maximum overdrive ", " soulwax ", " vitalic ", " digitalism ",
    " emperor machine ", " alter ego ", " juan maclean ", " justice remix ", " live ", " coachella ",
    " ultra music festival ", " festival ", " full set ", " dj set ", " setlist ", " full album ", " album all ",
    " archive ", " reminder ", " out now ", " watch now ", " stream online ", " vinyl ", " trailer ", " teaser ",
    " behind the ", " interview ", " short ", " shorts ", " memory tapes ", " the collaborators ", " making of ",
    " episode ", " anniversary ", " unboxed "
  ];
  return !blocked.some((token) => words.includes(token));
}

function dedupeArtistSongs(group, songs) {
  const byKey = new Map();
  for (const song of songs) {
    const key = canonicalSongKey(group, song);
    const current = byKey.get(key);
    if (!current || songPreferenceScore(song) > songPreferenceScore(current)) byKey.set(key, { ...song, dedupeKey: key });
  }
  return [...byKey.values()].sort((a, b) => (b.publishedAt || "").localeCompare(a.publishedAt || ""));
}

function canonicalSongKey(group, song) {
  const parsed = parseSongTitle(song.rawTitle || song.answer || song.title, group.name);
  const base = parsed.title || song.title || song.answer;
  return normalizeSongText(base)
    .replace(/\b(official|music|video|audio|visualizer|visualiser|lyrics?|lyric|clip|clean|explicit|version|ver|mv|hd|4k)\b/g, " ")
    .replace(/\b(feat|ft|featuring)\b.*$/g, "")
    .replace(/\s+/g, " ")
    .trim() || normalizeSongText(song.answer);
}

function songPreferenceScore(song) {
  const text = normalizeSongText(song.rawTitle || song.answer);
  let score = 0;
  if (text.includes("official music video")) score += 50;
  if (text.includes("official video")) score += 45;
  if (text.includes("official audio")) score += 40;
  if (text.includes("visualizer")) score += 20;
  if (text.includes("lyric")) score -= 10;
  if (text.includes("clean")) score -= 8;
  if (text.includes("explicit")) score += 3;
  if (song.thumbnail) score += 2;
  return score;
}

function cleanAlbumTitle(title, artist) {
  const clean = decodeHtml(title)
    .replace(/\s*\([^)]*(official|oficial|music|musical|video|audio|visualizer|mv)[^)]*\)\s*/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (/^BTS\b/i.test(clean) && !/\s[-\u2013\u2014]\s/.test(clean)) {
    const quoted = clean.match(/['"]([^'"]+)['"]/);
    if (quoted?.[1]) return `${artist} - ${quoted[1]}`;
  }
  return /\s[-\u2013\u2014]\s/.test(clean) ? clean : `${artist} - ${clean}`;
}

function songFromVideo(videoId, rawTitle, channel, publishedAt = "", thumbnail = "", durationSeconds = 0) {
  const parsed = parseSongTitle(rawTitle, channel);
  return {
    id: videoId,
    videoId,
    rawTitle: decodeHtml(rawTitle),
    artist: parsed.artist,
    title: parsed.title,
    answer: parsed.answer,
    link: `https://www.youtube.com/watch?v=${videoId}`,
    thumbnail: thumbnail || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    publishedAt,
    durationSeconds
  };
}

function parseSongTitle(rawTitle, fallbackArtist) {
  const clean = decodeHtml(rawTitle)
    .replace(/\s*\[[^\]]+\]\s*$/g, "")
    .replace(/\s*\([^)]*(official|oficial|visualizer|audio|video|lyrics?|letra|live|remix|edit|music|musical)[^)]*\)\s*/gi, " ")
    .replace(/\s*#\S+/g, "")
    .replace(/\s+/g, " ")
    .trim();

  const split = clean.match(/^(.+?)\s+[-\u2013\u2014]\s+(.+)$/);
  if (split) {
    return {
      artist: split[1].trim(),
      title: split[2].trim(),
      answer: `${split[1].trim()} - ${split[2].trim()}`
    };
  }

  return {
    artist: fallbackArtist,
    title: clean,
    answer: clean || rawTitle
  };
}

function normalizeSongText(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function uploadsPlaylistId(channelId) {
  return channelId.replace(/^UC/, "UU");
}

function uniqueSongs(songList) {
  const seen = new Set();
  return songList.filter((song) => {
    if (!song?.videoId || seen.has(song.videoId)) return false;
    seen.add(song.videoId);
    return true;
  });
}

async function convertPlaylist(request, env) {
  const body = await request.json().catch(() => ({}));
  const input = String(body.input || "").trim();
  const target = String(body.target || "").trim().toLowerCase();
  const platforms = new Set(["spotify", "youtube"]);

  if (!input) return json({ error: "Add a playlist URL" }, 400);
  if (!platforms.has(target)) return json({ error: "Choose Spotify or YouTube" }, 400);

  const source = detectPlaylistPlatform(input);
  if (!source) return json({ error: "Unsupported playlist URL" }, 400);
  if (source === target) return json({ error: "Choose a different target platform" }, 400);

  const tracks = await readTracksForConversion(input, source, env);
  if (!tracks.length) return json({ error: "No playlist tracks found" }, 404);

  const rows = [];
  for (const track of tracks) {
    const result = await searchPlatformLink(track, target, env);
    rows.push({ title: formatTrackQuery(track), matchTitle: result.title, link: result.link });
  }

  return json({ source, target, rows, message: `Converted ${rows.length} tracks` });
}

function detectPlaylistPlatform(input) {
  try {
    const url = new URL(input);
    const host = url.hostname.replace(/^www\./, "");
    if (["youtube.com", "youtu.be", "music.youtube.com", "m.youtube.com"].includes(host)) {
      if (url.searchParams.has("list") || getYouTubeVideoId(url)) return "youtube";
    }
    if (host === "open.spotify.com") return "spotify";
  } catch {
    return "";
  }
  return "";
}

async function readTracksForConversion(input, source, env) {
  if (source === "youtube") {
    const url = new URL(input);
    if (!url.searchParams.has("list") && getYouTubeVideoId(url)) {
      const row = await readYouTubeVideo(input, env);
      return [{ title: row.title, artist: "", sourceLink: row.link }];
    }
    const rows = await readYouTubePlaylist(input, () => {}, env);
    return rows.map((row) => ({ title: row.title, artist: "", sourceLink: row.link }));
  }
  if (source === "spotify") {
    const url = new URL(input);
    if (url.pathname.includes("/track/")) return [await readSpotifyTrack(input, env)];
    return readSpotifyPlaylist(input, () => {}, env);
  }
  throw new Error("Unsupported playlist URL");
}

async function searchPlatformLink(track, target, env) {
  if (target === "youtube") return searchYouTubeRow(track, env);
  if (target === "spotify") return searchSpotifyLink(track, env);
  throw new Error("Unsupported target platform");
}

async function readYouTubeVideo(input, env) {
  const url = new URL(input);
  const videoId = getYouTubeVideoId(url);
  if (!videoId) throw new Error("Missing YouTube video id");
  const link = `https://www.youtube.com/watch?v=${videoId}`;
  const title = await getYouTubeTitle(videoId, link, env);
  return { title, link };
}

async function readYouTubePlaylist(input, onProgress, env) {
  const url = new URL(input);
  const playlistId = url.searchParams.get("list");
  if (!playlistId) throw new Error("Missing YouTube playlist id");

  const videos = await readYouTubePlaylistVideos(playlistId, onProgress, env);
  return videos.map((video) => ({ title: video.title, link: `https://www.youtube.com/watch?v=${video.videoId}` }));
}

async function readYouTubePlaylistVideos(playlistId, onProgress, env) {
  onProgress(15, "Reading playlist");
  let videos = [];
  let apiError = null;
  if (env.YOUTUBE_API_KEY) {
    try {
      videos = await readYouTubePlaylistApi(playlistId, onProgress, env);
    } catch (error) {
      apiError = error;
      if (isQuotaError(error)) throw error;
      try {
        videos = await readYouTubePlaylistPage(playlistId);
      } catch {
        throw new Error(friendlyPlaylistError("youtube", error));
      }
    }
  } else {
    videos = await readYouTubePlaylistPage(playlistId);
  }

  if (!videos.length) throw new Error(friendlyPlaylistError("youtube", apiError));
  return videos;
}

async function readYouTubePlaylistApi(playlistId, onProgress, env) {
  const videos = [];
  let pageToken = "";

  do {
    const url = new URL("https://www.googleapis.com/youtube/v3/playlistItems");
    url.searchParams.set("part", "snippet");
    url.searchParams.set("maxResults", "50");
    url.searchParams.set("playlistId", playlistId);
    url.searchParams.set("key", env.YOUTUBE_API_KEY);
    if (pageToken) url.searchParams.set("pageToken", pageToken);

    const data = await fetchJson(url);
    for (const item of data.items || []) {
      const videoId = item.snippet?.resourceId?.videoId;
      const title = item.snippet?.title;
      const thumbnail = bestThumbnail(item.snippet?.thumbnails);
      if (videoId && title && title !== "Deleted video" && title !== "Private video") videos.push({ videoId, title, thumbnail });
    }
    pageToken = data.nextPageToken || "";
    onProgress(Math.min(80, 20 + videos.length), `Read ${videos.length} videos`);
  } while (pageToken);

  return videos;
}

async function readYouTubePlaylistPage(playlistId) {
  const html = await fetchText(`https://www.youtube.com/playlist?list=${encodeURIComponent(playlistId)}`);
  const data = extractInitialData(html);
  const videos = [];
  collectYouTubeRenderers(data, "playlistVideoRenderer", videos);
  return uniqueVideos(videos);
}

async function getYouTubeTitle(videoId, link, env) {
  try {
    const data = await fetchJson(`https://www.youtube.com/oembed?url=${encodeURIComponent(link)}&format=json`);
    if (data.title) return data.title;
  } catch {}

  if (env.YOUTUBE_API_KEY) {
    try {
      const url = new URL("https://www.googleapis.com/youtube/v3/videos");
      url.searchParams.set("part", "snippet");
      url.searchParams.set("id", videoId);
      url.searchParams.set("key", env.YOUTUBE_API_KEY);
      const data = await fetchJson(url);
      const title = data.items?.[0]?.snippet?.title;
      if (title) return decodeHtml(title);
    } catch {}
  }

  return `YouTube video ${videoId}`;
}

async function readSpotifyTrack(input, env) {
  const id = getSpotifyId(input, "track");
  if (!id) throw new Error("Missing Spotify track id");

  if (hasSpotifyCredentials(env)) {
    const token = await getSpotifyToken(env);
    const data = await fetchJson(`https://api.spotify.com/v1/tracks/${id}`, { headers: { Authorization: `Bearer ${token}` } });
    return spotifyTrackFromApi(data);
  }

  const data = await fetchJson(`https://open.spotify.com/oembed?url=${encodeURIComponent(input)}`);
  return parseSpotifyOembedTitle(data.title || "");
}

async function readSpotifyPlaylist(input, onProgress, env) {
  const id = getSpotifyId(input, "playlist");
  if (!id) throw new Error("Missing Spotify playlist id");
  if (!hasSpotifyCredentials(env)) throw new Error("Spotify playlist needs SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET");

  const token = await getSpotifyToken(env);
  const tracks = [];
  let next = `https://api.spotify.com/v1/playlists/${id}/tracks?limit=100&fields=items(track(name,artists(name))),next`;

  try {
    while (next) {
      const data = await fetchJson(next, { headers: { Authorization: `Bearer ${token}` } });
      for (const item of data.items || []) if (item.track?.name) tracks.push(spotifyTrackFromApi(item.track));
      next = data.next;
      onProgress(Math.min(45, 10 + tracks.length), `Read ${tracks.length} Spotify tracks`);
    }
  } catch (error) {
    if (!/Spotify request failed: 403\b|Request failed: 403\b/.test(error.message)) throw error;
    const embedTracks = await readSpotifyPlaylistEmbed(id);
    embedTracks.sourceWarning = `Spotify API denied full playlist access; public embed exposed ${embedTracks.length} tracks.`;
    return embedTracks;
  }

  return tracks;
}

async function readSpotifyPlaylistEmbed(id) {
  const html = await fetchText(`https://open.spotify.com/embed/playlist/${encodeURIComponent(id)}`);
  const data = extractNextData(html);
  const trackList = data?.props?.pageProps?.state?.data?.entity?.trackList || [];
  const tracks = trackList.filter((track) => track?.title).map((track) => ({ title: decodeHtml(track.title), artist: decodeHtml(track.subtitle || "") }));
  if (!tracks.length) throw new Error(friendlyPlaylistError("spotify"));
  return tracks;
}

async function searchYouTubeRow(track, env) {
  const query = formatTrackQuery(track);
  let video = null;
  try {
    video = await searchYouTubePage(query);
  } catch {}
  if (!video && useYouTubeSearchApi(env)) video = await searchYouTubeApi(query, "video", env);
  if (!video) throw new Error(`No YouTube result found for ${query}`);
  return { title: video.title, link: `https://www.youtube.com/watch?v=${video.videoId}` };
}

async function searchSpotifyLink(track, env) {
  if (!hasSpotifyCredentials(env)) throw new Error("Spotify search needs SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET");

  const token = await getSpotifyToken(env);
  const url = new URL("https://api.spotify.com/v1/search");
  url.searchParams.set("type", "track");
  url.searchParams.set("limit", "1");
  url.searchParams.set("q", formatTrackQuery(track));

  const data = await fetchJson(url, { headers: { Authorization: `Bearer ${token}` } });
  const item = data.tracks?.items?.[0];
  const link = item?.external_urls?.spotify;
  if (!link) throw new Error(`No Spotify result found for ${formatTrackQuery(track)}`);
  return { title: spotifyDisplayTitle(item), link };
}

async function searchYouTubeAlbum(query, onProgress, env) {
  onProgress(15, "Searching album playlist");

  const playlistRows = await searchYouTubeAlbumPlaylistRows(query, onProgress, env);
  if (playlistRows.length) return playlistRows;

  if (useYouTubeSearchApi(env)) {
    const playlist = await searchYouTubePlaylistApi(`${query} album`, env);
    if (playlist) {
      onProgress(35, `Reading playlist: ${playlist.title}`);
      const videos = await readYouTubePlaylistVideos(playlist.playlistId, onProgress, env);
      if (videos.length > 1) return videos.map((video) => ({ title: video.title, link: `https://www.youtube.com/watch?v=${video.videoId}` }));
    }
  }

  onProgress(60, "No playlist found, using top video");
  return [await searchYouTubeRow({ title: `${query} album`, artist: "" }, env)];
}

async function searchYouTubeAlbumPlaylistRows(query, onProgress, env) {
  const searches = [`${query} album playlist`, `${query} playlist`, `${query} album`];

  for (const search of searches) {
    let playlists = [];
    try {
      playlists = await searchYouTubePlaylistPage(search);
    } catch {
      continue;
    }

    for (const playlist of playlists.slice(0, 5)) {
      onProgress(35, `Reading playlist: ${playlist.title}`);
      try {
        const videos = await readYouTubePlaylistVideos(playlist.playlistId, onProgress, env);
        if (videos.length > 1) return videos.map((video) => ({ title: video.title, link: `https://www.youtube.com/watch?v=${video.videoId}` }));
      } catch {
        // Try the next playlist candidate before falling back to a top video.
      }
    }
  }

  return [];
}

async function searchYouTubeApi(query, type, env) {
  const url = new URL("https://www.googleapis.com/youtube/v3/search");
  url.searchParams.set("part", "snippet");
  url.searchParams.set("maxResults", "1");
  url.searchParams.set("type", type);
  url.searchParams.set("q", query);
  url.searchParams.set("key", env.YOUTUBE_API_KEY);

  const data = await fetchJson(url);
  const item = data.items?.[0];
  const videoId = item?.id?.videoId;
  const title = item?.snippet?.title;
  return videoId && title ? { videoId, title: decodeHtml(title) } : null;
}

async function searchYouTubePlaylistApi(query, env) {
  const url = new URL("https://www.googleapis.com/youtube/v3/search");
  url.searchParams.set("part", "snippet");
  url.searchParams.set("maxResults", "1");
  url.searchParams.set("type", "playlist");
  url.searchParams.set("q", query);
  url.searchParams.set("key", env.YOUTUBE_API_KEY);

  const data = await fetchJson(url);
  const item = data.items?.[0];
  const playlistId = item?.id?.playlistId;
  const title = item?.snippet?.title;
  return playlistId && title ? { playlistId, title: decodeHtml(title) } : null;
}

async function searchYouTubePlaylistPage(query) {
  const url = new URL("https://www.youtube.com/results");
  url.searchParams.set("search_query", query);
  url.searchParams.set("sp", "EgIQAw==");

  const html = await fetchText(url);
  const data = extractInitialData(html);
  const playlists = [];
  collectYouTubePlaylists(data, playlists);
  return uniquePlaylists(playlists);
}

async function searchYouTubePage(query) {
  const html = await fetchText(`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`);
  const data = extractInitialData(html);
  const videos = [];
  collectYouTubeRenderers(data, "videoRenderer", videos);
  return uniqueVideos(videos)[0] || null;
}

function getYouTubeVideoId(url) {
  if (url.hostname.includes("youtu.be")) return url.pathname.split("/").filter(Boolean)[0] || "";
  if (url.searchParams.get("v")) return url.searchParams.get("v");
  const parts = url.pathname.split("/").filter(Boolean);
  if (["shorts", "embed", "live"].includes(parts[0])) return parts[1] || "";
  return "";
}

function getSpotifyId(input, type) {
  const url = new URL(input);
  const match = url.pathname.match(new RegExp(`/${type}/([^/?]+)`));
  return match?.[1] || "";
}

function hasSpotifyCredentials(env) {
  return Boolean(env.SPOTIFY_CLIENT_ID && env.SPOTIFY_CLIENT_SECRET);
}

async function getSpotifyToken(env) {
  if (spotifyToken && spotifyToken.expiresAt > Date.now() + 60_000) return spotifyToken.value;

  const credentials = btoa(`${env.SPOTIFY_CLIENT_ID}:${env.SPOTIFY_CLIENT_SECRET}`);
  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { Authorization: `Basic ${credentials}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "client_credentials" })
  });

  if (!response.ok) throw new Error(`Spotify token failed: ${response.status}`);
  const data = await response.json();
  spotifyToken = { value: data.access_token, expiresAt: Date.now() + Number(data.expires_in || 3600) * 1000 };
  return spotifyToken.value;
}

function spotifyTrackFromApi(track) {
  return { title: track.name, artist: (track.artists || []).map((artist) => artist.name).join(" ") };
}

function parseSpotifyOembedTitle(title) {
  const parts = title.split(/\s(?:-|\||\*)\s|\s\u2022\s/);
  return { title: parts[0] || title || "Spotify track", artist: parts.slice(1).join(" ") || "" };
}

function formatTrackQuery(track) {
  return `${track.title || ""} ${track.artist || ""}`.trim();
}

function spotifyDisplayTitle(track) {
  const artist = (track.artists || []).map((item) => item.name).join(" ");
  return `${track.name || "Spotify track"}${artist ? ` - ${artist}` : ""}`;
}

function useYouTubeSearchApi(env) {
  return env.YOUTUBE_SEARCH_API === "1" && Boolean(env.YOUTUBE_API_KEY);
}

function extractInitialData(html) {
  const markers = ["var ytInitialData = ", "window[\"ytInitialData\"] = ", "ytInitialData = "];
  for (const marker of markers) {
    const start = html.indexOf(marker);
    if (start !== -1) {
      const jsonStart = html.indexOf("{", start);
      return JSON.parse(readBalancedObject(html, jsonStart));
    }
  }
  throw new Error("YouTube page data not found");
}

function extractNextData(html) {
  const match = html.match(/<script\s+id="__NEXT_DATA__"\s+type="application\/json">([\s\S]*?)<\/script>/i);
  if (!match?.[1]) throw new Error("Spotify embed data not found");
  return JSON.parse(match[1]);
}

function readBalancedObject(text, start) {
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = start; i < text.length; i += 1) {
    const char = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === "\"") inString = false;
      continue;
    }
    if (char === "\"") inString = true;
    if (char === "{") depth += 1;
    if (char === "}") depth -= 1;
    if (depth === 0) return text.slice(start, i + 1);
  }

  throw new Error("Malformed page data");
}

function collectYouTubeRenderers(value, rendererName, out) {
  if (!value || typeof value !== "object") return;
  if (value[rendererName]) {
    const renderer = value[rendererName];
    const videoId = renderer.videoId || renderer.navigationEndpoint?.watchEndpoint?.videoId;
    const title = textFromYouTubeTitle(renderer.title);
    const thumbnail = bestThumbnail(renderer.thumbnail?.thumbnails);
    const durationSeconds = durationFromYouTubeRenderer(renderer);
    if (videoId && title) out.push({ videoId, title, thumbnail, durationSeconds });
  }
  if (rendererName === "videoRenderer" && value.lockupViewModel?.contentType === "LOCKUP_CONTENT_TYPE_VIDEO") {
    const renderer = value.lockupViewModel;
    const command = renderer.rendererContext?.commandContext?.onTap?.innertubeCommand || {};
    const videoId = renderer.contentId || command.watchEndpoint?.videoId || "";
    const title = renderer.metadata?.lockupMetadataViewModel?.title?.content || "";
    const thumbnail = bestThumbnail(renderer.contentImage?.thumbnailViewModel?.image?.sources);
    const durationSeconds = durationFromYouTubeRenderer(renderer);
    if (videoId && title) out.push({ videoId, title: decodeHtml(title), thumbnail, durationSeconds });
  }
  for (const child of Object.values(value)) {
    if (Array.isArray(child)) for (const item of child) collectYouTubeRenderers(item, rendererName, out);
    else if (child && typeof child === "object") collectYouTubeRenderers(child, rendererName, out);
  }
}

function durationFromYouTubeRenderer(renderer) {
  const direct = textFromYouTubeTitle(renderer.lengthText);
  return parseDurationText(direct || findDurationText(renderer));
}

function findDurationText(value) {
  if (typeof value === "string") return parseDurationText(value) ? value : "";
  if (!value || typeof value !== "object") return "";
  for (const [key, child] of Object.entries(value)) {
    if (key === "url") continue;
    if (typeof child === "string" && parseDurationText(child)) return child;
    if (Array.isArray(child)) {
      for (const item of child) {
        const found = findDurationText(item);
        if (found) return found;
      }
    } else if (child && typeof child === "object") {
      const found = findDurationText(child);
      if (found) return found;
    }
  }
  return "";
}

function parseDurationText(value) {
  const text = String(value || "").trim();
  const clock = text.match(/^(\d{1,2}:)?\d{1,2}:\d{2}$/);
  if (clock) return text.split(":").reduce((sum, part) => (sum * 60) + Number(part), 0);
  const hours = Number(text.match(/(\d+)\s*(hour|hours|hora|horas)/i)?.[1] || 0);
  const minutes = Number(text.match(/(\d+)\s*(minute|minutes|minuto|minutos)/i)?.[1] || 0);
  const seconds = Number(text.match(/(\d+)\s*(second|seconds|segundo|segundos)/i)?.[1] || 0);
  return hours || minutes || seconds ? hours * 3600 + minutes * 60 + seconds : 0;
}

function bestThumbnail(thumbnails) {
  if (typeof thumbnails === "string") return thumbnails;
  if (!thumbnails || typeof thumbnails !== "object") return "";
  if (!Array.isArray(thumbnails)) {
    return bestThumbnail(
      thumbnails.maxres?.url ||
      thumbnails.standard?.url ||
      thumbnails.high?.url ||
      thumbnails.medium?.url ||
      thumbnails.default?.url
    );
  }
  const sorted = [...thumbnails].sort((a, b) => (b.width || 0) - (a.width || 0));
  return sorted[0]?.url || "";
}

function collectYouTubePlaylists(value, out) {
  if (!value || typeof value !== "object") return;

  if (value.playlistRenderer) {
    const renderer = value.playlistRenderer;
    const playlistId = renderer.playlistId || renderer.navigationEndpoint?.watchEndpoint?.playlistId || "";
    const title = textFromYouTubeTitle(renderer.title);
    if (playlistId && title) out.push({ playlistId, title });
  }

  if (value.lockupViewModel) {
    const renderer = value.lockupViewModel;
    const command = renderer.rendererContext?.commandContext?.onTap?.innertubeCommand || {};
    const browseId = command.browseEndpoint?.browseId || "";
    const playlistId = renderer.contentId || command.watchEndpoint?.playlistId || browseId.replace(/^VL/, "");
    const title = renderer.metadata?.lockupMetadataViewModel?.title?.content || "";
    if (playlistId && title) out.push({ playlistId, title: decodeHtml(title) });
  }

  for (const child of Object.values(value)) {
    if (Array.isArray(child)) for (const item of child) collectYouTubePlaylists(item, out);
    else if (child && typeof child === "object") collectYouTubePlaylists(child, out);
  }
}

function textFromYouTubeTitle(title) {
  if (!title) return "";
  if (typeof title.simpleText === "string") return decodeHtml(title.simpleText);
  if (Array.isArray(title.runs)) return decodeHtml(title.runs.map((run) => run.text || "").join(""));
  if (typeof title.text === "string") return decodeHtml(title.text);
  return "";
}

function uniqueVideos(videos) {
  const seen = new Set();
  return videos.filter((video) => {
    if (seen.has(video.videoId)) return false;
    seen.add(video.videoId);
    return true;
  });
}

function uniquePlaylists(playlists) {
  const seen = new Set();
  return playlists.filter((playlist) => {
    if (seen.has(playlist.playlistId)) return false;
    seen.add(playlist.playlistId);
    return true;
  });
}

function toCsv(rows) {
  const lines = [["Title", "YouTube Link"], ...rows.map((row) => [row.title, row.link])];
  return lines.map((line) => line.map(csvCell).join(";")).join("\r\n") + "\r\n";
}

function csvCell(value) {
  const text = String(value ?? "");
  return /[";\r\n]/.test(text) ? `"${text.replaceAll("\"", "\"\"")}"` : text;
}

function getPublicJob(id) {
  const job = jobs.get(id);
  if (!job) return { error: "Job not found" };
  return {
    id: job.id,
    status: job.status,
    progress: job.progress,
    message: job.message,
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
    items: job.items,
    rows: job.rows,
    csv: job.csv,
    artifact: job.artifact,
    errors: job.errors
  };
}

function jobEvent(id) {
  const job = getPublicJob(id);
  const body = `data: ${JSON.stringify(job)}\n\n`;
  return new Response(body, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache"
    }
  });
}

function downloadCsv(id) {
  const job = jobs.get(id);
  if (!job?.artifact) return json({ error: "CSV not ready" }, 404);
  return new Response(`\uFEFF${job.csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${job.artifact.name}"`
    }
  });
}

function json(payload, status = payload?.error ? 404 : 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" }
  });
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, { ...options, headers: { "User-Agent": "Mozilla/5.0 CSV metadata tool", ...(options.headers || {}) } });
  if (!response.ok) {
    const body = await response.text().catch(() => "");
    const isSpotify = new URL(String(url)).hostname.endsWith("spotify.com");
    const detail = getErrorMessage(body);
    const error = new Error(`${isSpotify ? "Spotify request failed" : "Request failed"}: ${response.status}${detail ? ` ${detail}` : ""}`);
    error.status = response.status;
    error.detail = detail;
    error.body = body;
    throw error;
  }
  return response.json();
}

async function fetchText(url, options = {}) {
  const response = await fetch(url, { ...options, headers: { "User-Agent": "Mozilla/5.0 CSV metadata tool", ...(options.headers || {}) } });
  if (!response.ok) throw new Error(`Request failed: ${response.status}`);
  return response.text();
}

function getErrorMessage(body) {
  if (!body) return "";
  try {
    const data = JSON.parse(body);
    return data?.error?.message || data?.error_description || data?.message || "";
  } catch {
    return "";
  }
}

function friendlyError(error) {
  if (isQuotaError(error)) return "API quota exceeded. Try again later or disable YouTube API usage.";
  if (isPrivatePlaylistError(error)) return "Playlist is private or unavailable. Make it public, then try again.";
  return error?.message || "Request failed";
}

function friendlyPlaylistError(platform, error = null) {
  if (isQuotaError(error)) return "API quota exceeded. Try again later or disable YouTube API usage.";
  if (platform === "spotify") return "Spotify playlist is private or unavailable. Make it public, then try again.";
  return "YouTube playlist is private, empty, or unavailable. Make it public, then try again.";
}

function isQuotaError(error) {
  const text = `${error?.message || ""} ${error?.detail || ""} ${error?.body || ""}`.toLowerCase();
  return /quota|ratelimit|rate limit|daily limit|exceeded/.test(text);
}

function isPrivatePlaylistError(error) {
  const text = `${error?.message || ""} ${error?.detail || ""} ${error?.body || ""}`.toLowerCase();
  return /private|forbidden|not found|playlistitemsnotaccessible|playlistnotfound|unavailable/.test(text);
}

function decodeHtml(value) {
  return String(value)
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(Number.parseInt(code, 16)))
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", "\"")
    .replaceAll("&apos;", "'")
    .replaceAll("&#39;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">");
}

async function createWolfRoomWorker(request, env) {
  if (!env.LEADERBOARD_DB) return json({ error: "El almacenamiento de salas no está configurado" }, 503);
  const room = createWolfRoom(await request.json().catch(() => ({})));
  if (!room) return json({ error: "Los datos de la sala o del jugador no son válidos" }, 400);
  const existing = await loadWolfRoomWorker(room.key, env);
  if (existing && isWolfHostConnected(existing)) return json({ error: "Ese nombre de sala ya está en uso" }, 409);
  if (existing) await env.LEADERBOARD_DB.prepare("DELETE FROM multiplayer_rooms WHERE room_key = ?").bind(wolfStorageKey(room.key)).run();
  const saved = await saveWolfRoomWorker(room, env, true);
  if (!saved) return json({ error: "No se pudo crear la sala" }, 409);
  return json(wolfRoomResponse(room, room.players[0]), 201);
}

async function getWolfRoomWorker(roomName, request, env) {
  if (!env.LEADERBOARD_DB) return json({ error: "El almacenamiento de salas no está configurado" }, 503);
  const url = new URL(request.url);
  try {
    const result = await mutateWolfRoomWorker(normalizeWolfRoomKey(decodeWolfRoomPathName(roomName)), env, (room) => {
      const player = touchWolfRoom(room, url.searchParams.get("playerId"), url.searchParams.get("token"));
      return player?.id || "";
    });
    const sessionPlayer = result.room.players.find((item) => item.id === result.value) || null;
    const viewPlayer = resolveWolfTestViewPlayer(result.room, sessionPlayer, url.searchParams.get("viewPlayerId"), url.searchParams.get("autoFollow") === "1");
    return json(wolfRoomResponse(result.room, viewPlayer, sessionPlayer));
  } catch (error) {
    return wolfWorkerError(error);
  }
}

async function handleWolfRoomActionWorker(request, roomName, action, env) {
  if (!env.LEADERBOARD_DB) return json({ error: "El almacenamiento de salas no está configurado" }, 503);
  const body = await request.json().catch(() => ({}));
  try {
    const result = await mutateWolfRoomWorker(normalizeWolfRoomKey(decodeWolfRoomPathName(roomName)), env, (room) => {
      if (action === "join") {
        const identity = normalizeWolfIdentity(body);
        if (!identity) throw new WolfGameError("Los datos del jugador no son válidos");
        const joined = replaceOrJoinWolfPlayer(room, identity);
        return { playerId: joined.player.id, created: joined.created };
      }
      const sessionPlayer = authenticateWolfPlayer(room, body);
      if (!sessionPlayer) throw new WolfGameError("Sesión no válida o reemplazada", 401);
      const actingPlayer = resolveWolfTestViewPlayer(room, sessionPlayer, body.asPlayerId, false);
      if (action === "start") startWolfGame(room, sessionPlayer, body.roles);
      else if (action === "start-sequence") startWolfSequence(room, sessionPlayer);
      else if (action === "action") submitWolfAction(room, actingPlayer, body.targetPlayerId);
      else if (action === "vote") submitWolfVote(room, actingPlayer, body.targetPlayerId);
      else if (action === "kick") kickWolfPlayer(room, sessionPlayer, String(body.targetPlayerId || ""));
      else if (action === "restart") restartWolfGame(room, sessionPlayer);
      else if (action === "skip-phase" || action === "test-skip") skipWolfPhase(room, sessionPlayer);
      else if (action === "narration-complete") completeWolfNarration(room, sessionPlayer, body.eventId);
      else if (action === "leave") leaveWolfRoom(room, sessionPlayer);
      return { playerId: sessionPlayer.id, created: false };
    });
    if (action === "leave") return json({ ok: true });
    const sessionPlayer = result.room.players.find((item) => item.id === result.value.playerId) || null;
    const viewPlayer = resolveWolfTestViewPlayer(result.room, sessionPlayer, body.asPlayerId, Boolean(body.autoFollow));
    return json(wolfRoomResponse(result.room, viewPlayer, sessionPlayer), action === "join" && result.value.created ? 201 : 200);
  } catch (error) {
    return wolfWorkerError(error);
  }
}

function decodeWolfRoomPathName(value) {
  try {
    return decodeURIComponent(String(value || ""));
  } catch {
    return String(value || "");
  }
}

async function mutateWolfRoomWorker(key, env, mutator) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const room = await loadWolfRoomWorker(key, env);
    if (!room) throw new WolfGameError("Sala no encontrada", 404);
    const value = mutator(room);
    if (await saveWolfRoomWorker(room, env)) return { room, value };
  }
  throw new WolfGameError("La sala cambió al mismo tiempo. Inténtalo de nuevo.", 409);
}

async function loadWolfRoomWorker(key, env) {
  const row = await env.LEADERBOARD_DB.prepare("SELECT state_json AS stateJson, updated_at AS updatedAt FROM multiplayer_rooms WHERE room_key = ?")
    .bind(wolfStorageKey(key)).first();
  if (!row?.stateJson) return null;
  try {
    return { ...JSON.parse(row.stateJson), _version: Number(row.updatedAt || 0) };
  } catch {
    return null;
  }
}

async function saveWolfRoomWorker(room, env, create = false) {
  const previousVersion = Number(room._version || 0);
  const version = Math.max(Date.now(), previousVersion + 1);
  room.updatedAt = version;
  const stateJson = JSON.stringify(room, (key, value) => key === "_version" ? undefined : value);
  let result;
  if (create) {
    result = await env.LEADERBOARD_DB.prepare("INSERT INTO multiplayer_rooms (room_key, state_json, updated_at) VALUES (?, ?, ?)")
      .bind(wolfStorageKey(room.key), stateJson, version).run();
  } else {
    result = await env.LEADERBOARD_DB.prepare("UPDATE multiplayer_rooms SET state_json = ?, updated_at = ? WHERE room_key = ? AND updated_at = ?")
      .bind(stateJson, version, wolfStorageKey(room.key), previousVersion).run();
  }
  const changed = Number(result?.meta?.changes ?? result?.changes ?? 0) > 0;
  if (changed) room._version = version;
  return changed;
}

function wolfStorageKey(key) {
  return `wolf:${key}`;
}

function wolfWorkerError(error) {
  if (error instanceof WolfGameError) return json({ error: error.message }, error.status);
  throw error;
}

async function createMindRoomWorker(request, env) {
  if (!env.LEADERBOARD_DB) return json({ error: "El almacenamiento de salas no está configurado" }, 503);
  const room = createMindRoom(await request.json().catch(() => ({})));
  if (!room) return json({ error: "Los datos de la sala o del jugador no son válidos" }, 400);
  const existing = await loadMindRoomWorker(room.key, env);
  if (existing && isMindHostConnected(existing)) return json({ error: "Ese nombre de sala ya está en uso" }, 409);
  if (existing) await env.LEADERBOARD_DB.prepare("DELETE FROM multiplayer_rooms WHERE room_key = ?").bind(mindStorageKey(room.key)).run();
  const saved = await saveMindRoomWorker(room, env, true);
  if (!saved) return json({ error: "No se pudo crear la sala" }, 409);
  return json(mindRoomResponse(room, room.players[0]), 201);
}

// El sondeo es la operación más frecuente del juego, así que solo escribe en D1
// cuando algo cambió de verdad: una fase con cuenta atrás que venció, o un
// lastSeen lo bastante viejo como para afectar al indicador de conexión.
async function getMindRoomWorker(roomName, request, env) {
  if (!env.LEADERBOARD_DB) return json({ error: "El almacenamiento de salas no está configurado" }, 503);
  const url = new URL(request.url);
  const key = normalizeMindRoomKey(decodeMindRoomPathName(roomName));
  const playerId = url.searchParams.get("playerId");
  const token = url.searchParams.get("token");
  try {
    const room = await loadMindRoomWorker(key, env);
    if (!room) throw new MindGameError("Sala no encontrada", 404);

    const previousRevision = Number(room.revision || 0);
    const player = authenticateMindPlayer(room, { playerId, token });
    const staleHeartbeat = Boolean(player) && Date.now() - Number(player.lastSeen || 0) > MIND_HEARTBEAT_MS;
    advanceMindTimedPhases(room);

    if (Number(room.revision || 0) === previousRevision && !staleHeartbeat) {
      return json(mindRoomResponse(room, player));
    }
    const result = await mutateMindRoomWorker(key, env, (fresh) => {
      const touched = touchMindRoom(fresh, playerId, token);
      return touched?.id || "";
    });
    const saved = result.room.players.find((item) => item.id === result.value) || null;
    return json(mindRoomResponse(result.room, saved));
  } catch (error) {
    return mindWorkerError(error);
  }
}

async function handleMindRoomActionWorker(request, roomName, action, env) {
  if (!env.LEADERBOARD_DB) return json({ error: "El almacenamiento de salas no está configurado" }, 503);
  const body = await request.json().catch(() => ({}));
  try {
    const result = await mutateMindRoomWorker(normalizeMindRoomKey(decodeMindRoomPathName(roomName)), env, (room) => {
      if (action === "join") {
        const identity = normalizeMindIdentity(body);
        if (!identity) throw new MindGameError("Los datos del jugador no son válidos");
        const joined = replaceOrJoinMindPlayer(room, identity);
        return { playerId: joined.player.id, created: joined.created };
      }
      const player = authenticateMindPlayer(room, body);
      if (!player) throw new MindGameError("Sesión no válida o reemplazada", 401);
      if (action === "start") startMindGame(room, player);
      else if (action === "ready") readyMindPlayer(room, player);
      else if (action === "next-level") nextMindLevel(room, player);
      else if (action === "play") playMindCard(room, player, body.card, String(body.actionId || ""));
      else if (action === "pause") pauseMindRoom(room, player);
      else if (action === "star-propose") proposeMindStar(room, player);
      else if (action === "star-vote") voteMindStar(room, player, Boolean(body.accept), String(body.voteId || ""));
      else if (action === "kick") kickMindPlayer(room, player, String(body.targetPlayerId || ""));
      else if (action === "restart") restartMindGame(room, player);
      else if (action === "leave") leaveMindRoom(room, player);
      return { playerId: player.id, created: false };
    });
    if (action === "leave") return json({ ok: true });
    const player = result.room.players.find((item) => item.id === result.value.playerId) || null;
    return json(mindRoomResponse(result.room, player), action === "join" && result.value.created ? 201 : 200);
  } catch (error) {
    return mindWorkerError(error);
  }
}

function decodeMindRoomPathName(value) {
  try {
    return decodeURIComponent(String(value || ""));
  } catch {
    return String(value || "");
  }
}

// Serialización por sala: si otra jugada ganó la carrera, la mutación se reevalúa
// contra el estado fresco en lugar de aplicarse sobre datos obsoletos.
async function mutateMindRoomWorker(key, env, mutator) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const room = await loadMindRoomWorker(key, env);
    if (!room) throw new MindGameError("Sala no encontrada", 404);
    const value = mutator(room);
    if (await saveMindRoomWorker(room, env)) return { room, value };
  }
  throw new MindGameError("La sala cambió al mismo tiempo. Inténtalo de nuevo.", 409);
}

async function loadMindRoomWorker(key, env) {
  const row = await env.LEADERBOARD_DB.prepare("SELECT state_json AS stateJson, updated_at AS updatedAt FROM multiplayer_rooms WHERE room_key = ?")
    .bind(mindStorageKey(key)).first();
  if (!row?.stateJson) return null;
  try {
    return { ...JSON.parse(row.stateJson), _version: Number(row.updatedAt || 0) };
  } catch {
    return null;
  }
}

async function saveMindRoomWorker(room, env, create = false) {
  const previousVersion = Number(room._version || 0);
  const version = Math.max(Date.now(), previousVersion + 1);
  room.updatedAt = version;
  const stateJson = JSON.stringify(room, (key, value) => key === "_version" ? undefined : value);
  let result;
  if (create) {
    result = await env.LEADERBOARD_DB.prepare("INSERT INTO multiplayer_rooms (room_key, state_json, updated_at) VALUES (?, ?, ?)")
      .bind(mindStorageKey(room.key), stateJson, version).run();
  } else {
    result = await env.LEADERBOARD_DB.prepare("UPDATE multiplayer_rooms SET state_json = ?, updated_at = ? WHERE room_key = ? AND updated_at = ?")
      .bind(stateJson, version, mindStorageKey(room.key), previousVersion).run();
  }
  const changed = Number(result?.meta?.changes ?? result?.changes ?? 0) > 0;
  if (changed) room._version = version;
  return changed;
}

function mindStorageKey(key) {
  return `mind:${key}`;
}

function mindWorkerError(error) {
  if (error instanceof MindGameError) return json({ error: error.message }, error.status);
  throw error;
}

// --- Numbers ---------------------------------------------------------------
// Mismo esquema que Sincronía: una fila JSON por sala con prefijo "numbers:" y
// escritura optimista. Cada respuesta es distinta para cada jugador (lleva los
// valores de los demás y oculta el propio), así que nunca debe cachearse.

function numbersJson(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store, private" }
  });
}

function numbersWorkerError(error) {
  if (error instanceof NumbersGameError) return numbersJson({ error: error.message }, error.status);
  throw error;
}

function numbersStorageKey(key) {
  return `numbers:${key}`;
}

async function createNumbersRoomWorker(request, env) {
  if (!env.LEADERBOARD_DB) return numbersJson({ error: "El almacenamiento de salas no está configurado" }, 503);
  const room = createNumbersRoom(await request.json().catch(() => ({})));
  if (!room) return numbersJson({ error: "Los datos de la sala o del jugador no son válidos" }, 400);
  const existing = await loadNumbersRoomWorker(room.key, env);
  if (existing && isNumbersHostConnected(existing)) return numbersJson({ error: "Ese nombre de sala ya está en uso" }, 409);
  if (existing) await env.LEADERBOARD_DB.prepare("DELETE FROM multiplayer_rooms WHERE room_key = ?").bind(numbersStorageKey(room.key)).run();
  const saved = await saveNumbersRoomWorker(room, env, true);
  if (!saved) return numbersJson({ error: "No se pudo crear la sala" }, 409);
  return numbersJson(numbersRoomResponse(room, room.players[0]), 201);
}

// El sondeo solo escribe en D1 cuando el lastSeen guardado es lo bastante viejo
// como para afectar al indicador de conexión. Numbers no tiene fases con reloj.
async function getNumbersRoomWorker(roomName, request, env) {
  if (!env.LEADERBOARD_DB) return numbersJson({ error: "El almacenamiento de salas no está configurado" }, 503);
  const url = new URL(request.url);
  const key = normalizeNumbersRoomKey(decodeMindRoomPathName(roomName));
  const playerId = url.searchParams.get("playerId");
  const token = url.searchParams.get("token");
  try {
    const room = await loadNumbersRoomWorker(key, env);
    if (!room) throw new NumbersGameError("Sala no encontrada", 404);
    const player = authenticateNumbersPlayer(room, { playerId, token });
    if (!player || Date.now() - Number(player.lastSeen || 0) <= NUMBERS_HEARTBEAT_MS) {
      return numbersJson(numbersRoomResponse(room, player));
    }
    const result = await mutateNumbersRoomWorker(key, env, (fresh) => touchNumbersRoom(fresh, playerId, token)?.id || "");
    const saved = result.room.players.find((item) => item.id === result.value) || null;
    return numbersJson(numbersRoomResponse(result.room, saved));
  } catch (error) {
    return numbersWorkerError(error);
  }
}

async function handleNumbersRoomActionWorker(request, roomName, action, env) {
  if (!env.LEADERBOARD_DB) return numbersJson({ error: "El almacenamiento de salas no está configurado" }, 503);
  const body = await request.json().catch(() => ({}));
  const key = normalizeNumbersRoomKey(decodeMindRoomPathName(roomName));
  try {
    const result = await mutateNumbersRoomWorker(key, env, (room) => {
      if (action === "join") {
        const identity = normalizeNumbersIdentity(body);
        if (!identity) throw new NumbersGameError("Los datos del jugador no son válidos");
        const joined = joinNumbersRoom(room, identity);
        return { playerId: joined.player.id, created: joined.created };
      }
      const player = touchNumbersRoom(room, body.playerId, body.token);
      if (!player) throw new NumbersGameError("Sesión no válida o reemplazada", 401);
      // Si otra petición ganó la carrera, esta se reevalúa contra el estado fresco y
      // dealNumbersRound() la descarta al ver que la ronda ya avanzó.
      if (action === "deal") dealNumbersRound(room, player, { mode: body.mode, baseRound: body.baseRound });
      else if (action === "leave") return { playerId: player.id, created: false, closeRoom: leaveNumbersRoom(room, player).closeRoom };
      return { playerId: player.id, created: false };
    });
    if (action === "leave") {
      if (result.value.closeRoom) {
        await env.LEADERBOARD_DB.prepare("DELETE FROM multiplayer_rooms WHERE room_key = ?").bind(numbersStorageKey(key)).run();
      }
      return numbersJson({ ok: true });
    }
    const player = result.room.players.find((item) => item.id === result.value.playerId) || null;
    return numbersJson(numbersRoomResponse(result.room, player), action === "join" && result.value.created ? 201 : 200);
  } catch (error) {
    return numbersWorkerError(error);
  }
}

async function mutateNumbersRoomWorker(key, env, mutator) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const room = await loadNumbersRoomWorker(key, env);
    if (!room) throw new NumbersGameError("Sala no encontrada", 404);
    const value = mutator(room);
    if (await saveNumbersRoomWorker(room, env)) return { room, value };
  }
  throw new NumbersGameError("La sala cambió al mismo tiempo. Inténtalo de nuevo.", 409);
}

async function loadNumbersRoomWorker(key, env) {
  const row = await env.LEADERBOARD_DB.prepare("SELECT state_json AS stateJson, updated_at AS updatedAt FROM multiplayer_rooms WHERE room_key = ?")
    .bind(numbersStorageKey(key)).first();
  if (!row?.stateJson) return null;
  try {
    return { ...JSON.parse(row.stateJson), _version: Number(row.updatedAt || 0) };
  } catch {
    return null;
  }
}

async function saveNumbersRoomWorker(room, env, create = false) {
  const previousVersion = Number(room._version || 0);
  const version = Math.max(Date.now(), previousVersion + 1);
  room.updatedAt = version;
  const stateJson = JSON.stringify(room, (key, value) => key === "_version" ? undefined : value);
  let result;
  if (create) {
    result = await env.LEADERBOARD_DB.prepare("INSERT INTO multiplayer_rooms (room_key, state_json, updated_at) VALUES (?, ?, ?)")
      .bind(numbersStorageKey(room.key), stateJson, version).run();
  } else {
    result = await env.LEADERBOARD_DB.prepare("UPDATE multiplayer_rooms SET state_json = ?, updated_at = ? WHERE room_key = ? AND updated_at = ?")
      .bind(stateJson, version, numbersStorageKey(room.key), previousVersion).run();
  }
  const changed = Number(result?.meta?.changes ?? result?.changes ?? 0) > 0;
  if (changed) room._version = version;
  return changed;
}

// --- Cuenta Atrás ----------------------------------------------------------
// Mismo esquema que Numbers: una fila JSON por sala con prefijo "countdown:" y
// escritura optimista que reejecuta toda la mutación contra el estado fresco.
// Las reglas y el despacho viven en countdown-engine.js, compartido con server.js.

function countdownJson(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store, private" }
  });
}

function countdownWorkerError(error) {
  if (error instanceof CountdownGameError) return countdownJson({ error: error.message }, error.status);
  throw error;
}

function countdownStorageKey(key) {
  return `countdown:${key}`;
}

async function createCountdownRoomWorker(request, env) {
  if (!env.LEADERBOARD_DB) return countdownJson({ error: "El almacenamiento de salas no está configurado" }, 503);
  const room = createCountdownRoom(await request.json().catch(() => ({})));
  if (!room) return countdownJson({ error: "Los datos de la sala o del jugador no son válidos" }, 400);
  const existing = await loadCountdownRoomWorker(room.key, env);
  if (existing && isCountdownHostConnected(existing)) return countdownJson({ error: "Ese nombre de sala ya está en uso" }, 409);
  if (existing) await env.LEADERBOARD_DB.prepare("DELETE FROM multiplayer_rooms WHERE room_key = ?").bind(countdownStorageKey(room.key)).run();
  const saved = await saveCountdownRoomWorker(room, env, true);
  if (!saved) return countdownJson({ error: "No se pudo crear la sala" }, 409);
  return countdownJson(countdownRoomResponse(room, room.players[0]), 201);
}

// El sondeo es la petición más frecuente: solo escribe en D1 si venció una fase con
// reloj (fin de ronda, fin de pausa) o si el lastSeen guardado ya es viejo.
async function getCountdownRoomWorker(roomName, request, env) {
  if (!env.LEADERBOARD_DB) return countdownJson({ error: "El almacenamiento de salas no está configurado" }, 503);
  const url = new URL(request.url);
  const key = normalizeCountdownRoomKey(decodeMindRoomPathName(roomName));
  const query = { playerId: url.searchParams.get("playerId"), token: url.searchParams.get("token"), asPlayerId: url.searchParams.get("asPlayerId") };
  try {
    const room = await loadCountdownRoomWorker(key, env);
    if (!room) throw new CountdownGameError("Sala no encontrada", 404);
    const read = readCountdownRoom(room, query);
    const staleHeartbeat = read.session && Date.now() - Number(read.session.lastSeen || 0) > COUNTDOWN_HEARTBEAT_MS;
    if (!read.changed && !staleHeartbeat) return countdownJson(countdownRoomResponse(room, read.viewer, read.session));
    const result = await mutateCountdownRoomWorker(key, env, (fresh) => {
      const freshRead = readCountdownRoom(fresh, query);
      if (freshRead.session) touchCountdownRoom(fresh, query.playerId, query.token);
      return freshRead;
    });
    return countdownJson(countdownRoomResponse(result.room, result.value.viewer, result.value.session));
  } catch (error) {
    return countdownWorkerError(error);
  }
}

async function handleCountdownRoomActionWorker(request, roomName, action, env) {
  if (!env.LEADERBOARD_DB) return countdownJson({ error: "El almacenamiento de salas no está configurado" }, 503);
  const body = await request.json().catch(() => ({}));
  const key = normalizeCountdownRoomKey(decodeMindRoomPathName(roomName));
  try {
    const result = await mutateCountdownRoomWorker(key, env, (room) => applyCountdownAction(room, action, body));
    if (result.value.left) {
      if (result.value.closeRoom) {
        await env.LEADERBOARD_DB.prepare("DELETE FROM multiplayer_rooms WHERE room_key = ?").bind(countdownStorageKey(key)).run();
      }
      return countdownJson({ ok: true });
    }
    return countdownJson(countdownRoomResponse(result.room, result.value.viewer, result.value.session), result.value.status);
  } catch (error) {
    return countdownWorkerError(error);
  }
}

// Cada intento fallido significa que otro jugador guardó antes. Reintentar en el acto
// hace que los que chocaron vuelvan a chocar juntos (pasa al unirse varios a la vez),
// así que se espera un tiempo aleatorio, cada vez mayor, para separarlos.
const COUNTDOWN_WRITE_ATTEMPTS = 12;
const COUNTDOWN_RETRY_MAX_MS = 400;

async function mutateCountdownRoomWorker(key, env, mutator) {
  for (let attempt = 0; attempt < COUNTDOWN_WRITE_ATTEMPTS; attempt += 1) {
    if (attempt > 0) {
      const ceiling = Math.min(COUNTDOWN_RETRY_MAX_MS, 25 * 2 ** attempt);
      await new Promise((resolve) => setTimeout(resolve, Math.random() * ceiling));
    }
    const room = await loadCountdownRoomWorker(key, env);
    if (!room) throw new CountdownGameError("Sala no encontrada", 404);
    const value = mutator(room);
    if (await saveCountdownRoomWorker(room, env)) return { room, value };
  }
  throw new CountdownGameError("La sala cambió al mismo tiempo. Inténtalo de nuevo.", 409);
}

async function loadCountdownRoomWorker(key, env) {
  const row = await env.LEADERBOARD_DB.prepare("SELECT state_json AS stateJson, updated_at AS updatedAt FROM multiplayer_rooms WHERE room_key = ?")
    .bind(countdownStorageKey(key)).first();
  if (!row?.stateJson) return null;
  try {
    return { ...JSON.parse(row.stateJson), _version: Number(row.updatedAt || 0) };
  } catch {
    return null;
  }
}

async function saveCountdownRoomWorker(room, env, create = false) {
  const previousVersion = Number(room._version || 0);
  const version = Math.max(Date.now(), previousVersion + 1);
  room.updatedAt = version;
  const stateJson = JSON.stringify(room, (key, value) => key === "_version" ? undefined : value);
  let result;
  if (create) {
    result = await env.LEADERBOARD_DB.prepare("INSERT INTO multiplayer_rooms (room_key, state_json, updated_at) VALUES (?, ?, ?)")
      .bind(countdownStorageKey(room.key), stateJson, version).run();
  } else {
    result = await env.LEADERBOARD_DB.prepare("UPDATE multiplayer_rooms SET state_json = ?, updated_at = ? WHERE room_key = ? AND updated_at = ?")
      .bind(stateJson, version, countdownStorageKey(room.key), previousVersion).run();
  }
  const changed = Number(result?.meta?.changes ?? result?.changes ?? 0) > 0;
  if (changed) room._version = version;
  return changed;
}

// --- Bajo Cero ---------------------------------------------------------------
// Mismo esquema que Cuenta Atrás: una fila JSON por sala con prefijo "belowzero:" y
// escritura optimista. Las reglas viven en belowzero-engine.js, compartido con server.js.

function belowZeroJson(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store, private" }
  });
}

function belowZeroWorkerError(error) {
  if (error instanceof BelowZeroGameError) return belowZeroJson({ error: error.message }, error.status);
  throw error;
}

function belowZeroStorageKey(key) {
  return `belowzero:${key}`;
}

async function createBelowZeroRoomWorker(request, env) {
  if (!env.LEADERBOARD_DB) return belowZeroJson({ error: "El almacenamiento de salas no está configurado" }, 503);
  const room = createBelowZeroRoom(await request.json().catch(() => ({})));
  if (!room) return belowZeroJson({ error: "Los datos de la sala o del jugador no son válidos" }, 400);
  const existing = await loadBelowZeroRoomWorker(room.key, env);
  if (existing && isBelowZeroHostConnected(existing)) return belowZeroJson({ error: "Ese nombre de sala ya está en uso" }, 409);
  if (existing) await env.LEADERBOARD_DB.prepare("DELETE FROM multiplayer_rooms WHERE room_key = ?").bind(belowZeroStorageKey(room.key)).run();
  const saved = await saveBelowZeroRoomWorker(room, env, true);
  if (!saved) return belowZeroJson({ error: "No se pudo crear la sala" }, 409);
  return belowZeroJson(belowZeroRoomResponse(room, room.players[0]), 201);
}

// El sondeo es la petición más frecuente: solo escribe en D1 si ha jugado algún bot o
// si el lastSeen guardado ya es viejo.
async function getBelowZeroRoomWorker(roomName, request, env) {
  if (!env.LEADERBOARD_DB) return belowZeroJson({ error: "El almacenamiento de salas no está configurado" }, 503);
  const url = new URL(request.url);
  const key = normalizeBelowZeroRoomKey(decodeMindRoomPathName(roomName));
  const query = { playerId: url.searchParams.get("playerId"), token: url.searchParams.get("token") };
  try {
    const room = await loadBelowZeroRoomWorker(key, env);
    if (!room) throw new BelowZeroGameError("Sala no encontrada", 404);
    const read = readBelowZeroRoom(room, query);
    const staleHeartbeat = read.player && Date.now() - Number(read.player.lastSeen || 0) > BELOWZERO_HEARTBEAT_MS;
    if (!read.changed && !staleHeartbeat) return belowZeroJson(belowZeroRoomResponse(room, read.player));
    const result = await mutateBelowZeroRoomWorker(key, env, (fresh) => {
      const freshRead = readBelowZeroRoom(fresh, query);
      if (freshRead.player) touchBelowZeroRoom(fresh, query.playerId, query.token);
      return freshRead;
    });
    return belowZeroJson(belowZeroRoomResponse(result.room, result.value.player));
  } catch (error) {
    return belowZeroWorkerError(error);
  }
}

async function handleBelowZeroRoomActionWorker(request, roomName, action, env) {
  if (!env.LEADERBOARD_DB) return belowZeroJson({ error: "El almacenamiento de salas no está configurado" }, 503);
  const body = await request.json().catch(() => ({}));
  const key = normalizeBelowZeroRoomKey(decodeMindRoomPathName(roomName));
  try {
    const result = await mutateBelowZeroRoomWorker(key, env, (room) => applyBelowZeroAction(room, action, body || {}));
    if (result.value.left) {
      if (result.value.closeRoom) {
        await env.LEADERBOARD_DB.prepare("DELETE FROM multiplayer_rooms WHERE room_key = ?").bind(belowZeroStorageKey(key)).run();
      }
      return belowZeroJson({ ok: true });
    }
    return belowZeroJson(belowZeroRoomResponse(result.room, result.value.player), result.value.status);
  } catch (error) {
    return belowZeroWorkerError(error);
  }
}

async function mutateBelowZeroRoomWorker(key, env, mutator) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const room = await loadBelowZeroRoomWorker(key, env);
    if (!room) throw new BelowZeroGameError("Sala no encontrada", 404);
    const value = mutator(room);
    if (await saveBelowZeroRoomWorker(room, env)) return { room, value };
  }
  throw new BelowZeroGameError("La sala cambió al mismo tiempo. Inténtalo de nuevo.", 409);
}

async function loadBelowZeroRoomWorker(key, env) {
  const row = await env.LEADERBOARD_DB.prepare("SELECT state_json AS stateJson, updated_at AS updatedAt FROM multiplayer_rooms WHERE room_key = ?")
    .bind(belowZeroStorageKey(key)).first();
  if (!row?.stateJson) return null;
  try {
    return { ...JSON.parse(row.stateJson), _version: Number(row.updatedAt || 0) };
  } catch {
    return null;
  }
}

async function saveBelowZeroRoomWorker(room, env, create = false) {
  const previousVersion = Number(room._version || 0);
  const version = Math.max(Date.now(), previousVersion + 1);
  room.updatedAt = version;
  const stateJson = JSON.stringify(room, (key, value) => key === "_version" ? undefined : value);
  let result;
  if (create) {
    result = await env.LEADERBOARD_DB.prepare("INSERT INTO multiplayer_rooms (room_key, state_json, updated_at) VALUES (?, ?, ?)")
      .bind(belowZeroStorageKey(room.key), stateJson, version).run();
  } else {
    result = await env.LEADERBOARD_DB.prepare("UPDATE multiplayer_rooms SET state_json = ?, updated_at = ? WHERE room_key = ? AND updated_at = ?")
      .bind(stateJson, version, belowZeroStorageKey(room.key), previousVersion).run();
  }
  const changed = Number(result?.meta?.changes ?? result?.changes ?? 0) > 0;
  if (changed) room._version = version;
  return changed;
}
