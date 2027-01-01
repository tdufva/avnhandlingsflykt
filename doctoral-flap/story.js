import { OBSTACLES } from "./obstacles.js";

export const MODES = {
  classic: ["Klassiskt", "Flyg fritt efter tre höga och tre låga passager."],
  voice: [
    "Röstutmaning",
    "Ta ton, viska och försvara din teori. Bara ljudnivån räknas.",
  ],
  party: [
    "Karonkaläge",
    "Hela salen styr i 90 sekunder. Tryck F för helskärm. Alla kommer i mål!",
  ],
};

export const CHAPTERS = [
  {
    from: 0,
    name: "Entusiasm",
    ink: "#ffce36",
    thought: "Jag har ju fyra hela år!",
  },
  {
    from: 15,
    name: "Teoribildning",
    ink: "#65c3e9",
    thought: "Jag skulle ju bara läsa en artikel.",
  },
  {
    from: 35,
    name: "Existentiell kris",
    ink: "#9d81dc",
    thought: "Men vad menar jag egentligen med ”mening”?",
  },
  {
    from: 55,
    name: "Prokrastinering",
    ink: "#59ceaa",
    thought: "En maska till. Sen skriver jag.",
  },
  {
    from: 75,
    name: "Slutspurten",
    ink: "#ff7873",
    thought: "Det här blir en fotnot.",
  },
  {
    from: 95,
    name: "Disputation",
    ink: "#ffbb00",
    thought: "Ingen har läst den så noga som jag.",
  },
];

export const PARTY_SECONDS = 90;
export const SPECIALS = [
  {
    id: "reviewer",
    title: "Reviewer 2",
    warning: "Luckan ska flyttas",
    active: "En helt ny lucka!",
  },
  {
    id: "turn",
    title: "Teoretisk vändning",
    warning: "Campus vänds upp och ner",
    active: "Samma styrning, ny världsbild",
  },
  {
    id: "pencil",
    title: "En liten revidering",
    warning: "Se upp för rödpennan",
    active: "Rödpennan stryker en mening",
  },
  {
    id: "knit",
    title: "Stickprojektet",
    warning: "Det börjar klia i fingrarna",
    active: "Bara ett varv till…",
  },
  {
    id: "reverse",
    title: "Administrativ omorganisation",
    warning: "Styrningen byter håll",
    active: "Omvänd styrning",
  },
  {
    id: "giant",
    title: "Akademiskt självförtroende",
    warning: "Johanna växer",
    active: "Stor och osårbar!",
  },
];

function role(id, title, message, cue) {
  const def = OBSTACLES.find((o) => o.id === id);
  return {
    ...def,
    title: title || def.title,
    message: message || def.message,
    cue,
  };
}
export const VOICE_GATES = [
  role("grant", null, "”MIN FORSKNING ÄR VIKTIG!”", "ÖVERTYGA FINANSIÄRERNA!"),
  role(
    "supervisor",
    "Handledaren i korridoren",
    null,
    "Schhh… Hon har sett dig.",
  ),
  role("theory", "Seminarium", null, "Försvara din teori! HÖGRE!"),
  role("reading", "Biblioteket", "Tyst läsesal", "Absolut tystnad."),
  role("conference", "Konferensen", null, "Gör din forskning relevant!"),
  role("reviewer", null, null, "SKRIK INOMBORDS."),
];
export const DEFENCE = [
  role("opponent", "Opponent", "Vad är ditt bidrag?", "Försvara ditt bidrag!"),
  role("strategy", "Kustos", "Vi ber om tystnad.", "Låt kustos tala."),
  role(
    "colleagues",
    "En fråga från publiken",
    "Egentligen mer en kommentar…",
    "Tacka för kommentaren!",
  ),
];
const cues = [
  [
    "Höj rösten för humaniora!",
    "Förklara varför det behövs mer tid!",
    "Säg det så att sista raden hör!",
  ],
  [
    "Tyst! Någon skriver protokoll.",
    "Låt frågan hänga i luften.",
    "Andas. Svara inte på mejlet.",
  ],
  [
    "Håll en jämn akademisk ton.",
    "Läs högt ur metoddelen.",
    "Håll tanken. Och tonen.",
  ],
];
export function mixedCue(def, height, index) {
  const scripted = VOICE_GATES.find(
    (v, i) => v.id === def.id && i % 2 === height,
  );
  return scripted?.cue ?? cues[height][index % 3];
}

export const FOOTNOTE = {
  title: "Fotnot",
  effect: "save",
  sound: "paper",
  print: "footnote",
};
export const SETBACKS = [
  "Kort fikapaus!",
  "Tillbaka efter sakkunniggranskning.",
  "En smärre metodfråga.",
  "Vi tillsätter en arbetsgrupp!",
];
export function drawCard(deck, choices) {
  if (!deck.length) deck.push(...choices);
  return deck.splice(Math.floor(Math.random() * deck.length), 1)[0];
}
