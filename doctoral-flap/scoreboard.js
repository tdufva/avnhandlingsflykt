import { CONFIG } from "./config.js";
import { CHAPTERS, MODES } from "./story.js";
const $ = (id) => document.getElementById(id);
function put(id, value) {
  const node = $(id);
  if (node.textContent !== value) node.textContent = value;
}
export function selectedMode() {
  return document.querySelector('input[name="mode"]:checked').value;
}
export function chooseMode() {
  put("mode-hint", MODES[selectedMode()][1]);
}
const calls = {
  high: ["ROPA!", "Håll inne"],
  low: ["TYST!", "Släpp"],
  normal: ["PRATA!", "Korta tryck"],
  cheer: ["APPLÅDER!", ""],
  impact: ["OJ!", ""],
  ready: ["REDO?", ""],
};
function partyCall(game, gate) {
  if (game.stage === "warmup")
    return game.time < 3 ? "high" : game.time < 6 ? "low" : "normal";
  if (!gate) return game.finale === "defence" ? "cheer" : "normal";
  // Give the whole room one stable command per gap, even if a voice wavers.
  if (Math.abs(gate.base - 250) < 60) return "normal";
  const rise = gate.base < 250;
  return rise !== game.reversed ? "high" : "low";
}
function audience(game, gate, voice) {
  const count = game.countdown;
  const practice = game.practiceCall;
  const kind = count
    ? "ready"
    : game.impact
      ? "impact"
      : (practice ?? partyCall(game, gate));
  const [word, keys] = calls[kind];
  if ($("audience").dataset.call !== kind) $("audience").dataset.call = kind;
  put("audience-word", word);
  let note = cue(game, gate);
  let phase =
    game.finale === "defence" ? "Disputation" : CHAPTERS[game.chapter].name;
  if (game.impact) phase = "Klockan står still";
  if (game.intro) phase = "Publikövning";
  if (count) {
    const next = game.obstacles.find(
      (o) => !o.passed && o !== game.impact?.gate,
    );
    note = "Efter ettan · " + calls[partyCall(game, next)][0];
    put("count-label", game.intro ? "Vi startar om" : "Vi fortsätter om");
    put("count", String(count));
  } else if (practice) {
    const high = practice === "high";
    note = high
      ? "Alla på en gång! ”Heja Johanna!”"
      : "Nu blir hela salen tyst.";
    const matched = game.intro.matched === practice;
    const panel = $("practice");
    if (panel.dataset.call !== practice) panel.dataset.call = practice;
    panel.classList.toggle("matched", matched);
    put("practice-step", high ? "Övning 1 / 2" : "Övning 2 / 2");
    put(
      "practice-tip",
      high
        ? matched
          ? "Bra! Hon lyfter!"
          : "Ropa så lyfter hon!"
        : matched
          ? "Bra! Hon sjunker!"
          : "Låt henne sjunka!",
    );
    const progress =
      (game.intro.age - (high ? 0 : CONFIG.practiceCueSeconds)) /
      CONFIG.practiceCueSeconds;
    $("practice-progress").style.transform =
      "scaleX(" + Math.max(0, progress) + ")";
  } else if (game.impact) {
    note = game.impact.message;
  } else if (game.stage === "warmup") {
    phase =
      "Uppvärmning · " + Math.ceil(CONFIG.warmupSeconds - game.time) + " s";
    note = {
      high: "Nu kör vi! Flyg upp över Arken!",
      low: "Smyg förbi biblioteket.",
      normal: "Prata med vanlig röst.",
    }[kind];
  } else if (game.reversed) note = "Omvänt! Följ den stora skylten.";
  put("cue", note);
  put("chapter", !voice && keys ? phase + " · " + keys : phase);
  return kind === "high" || kind === "low" ? kind : "";
}
function instruction(game, voice, stage, gate) {
  const round = `${Math.floor(game.passed / 2) + 1}/${CONFIG.guidedPairs}`;
  if (stage === "warmup")
    return `Uppvärmning · ${Math.ceil(CONFIG.warmupSeconds - game.time)} s kvar`;
  if (stage === "high")
    return `↑ Flyg högt · ${voice ? "Prata högt" : "Håll inne"} · ${round}`;
  if (stage === "low")
    return `↓ Flyg lågt · ${voice ? "Var tyst" : "Släpp"} · ${round}`;
  if (game.interlude)
    return game.finale === "mail" ? "Inkorgen · 1 oläst" : "Manus inlämnat";
  if (game.finale === "defence" && !gate) return "Dags för applåder!";
  if (game.mode === "classic" && !game.finale && !game.reversed)
    return game.time - game.mixedStart < 3
      ? "↑ Till mitten · Fri flygning"
      : "Fri flygning · Sikta på luckorna";
  const height = gate?.center ?? 250;
  const delta = game.player.y + game.player.vy * 0.42 - height;
  const up = height <= 155 || (height < 350 && delta > 44);
  const down = height >= 350 || (height > 155 && delta < -44);
  const action =
    !up && !down
      ? voice
        ? "Prata normalt"
        : "Korta tryck"
      : up !== game.reversed
        ? voice
          ? "Prata högt"
          : "Håll inne"
        : voice
          ? "Var tyst"
          : "Släpp";
  return `${up ? "↑" : down ? "↓" : "→"} ${action} · ${game.finale === "defence" ? game.defended + 1 + "/3" : game.finale === "rework" ? "Revidera" : "Fri flygning"}`;
}
function cue(game, gate) {
  if (game.interlude)
    return game.finale === "mail" ? "En liten revidering…" : "Äntligen!";
  if (game.finale === "defence")
    return gate ? gate.def.title + " · " + gate.def.cue : "Res er för doktorn!";
  if (game.finale === "rework")
    return 100 - game.score + " % kvar att skriva om!";
  if (game.stage === "warmup")
    return game.mode === "voice"
      ? "Säg ”MIN FORSKNING ÄR VIKTIG!”"
      : "Hitta balansen och prova att sväva.";
  if (game.mode !== "classic" && gate) {
    if (game.reversed) return "Omvänt! Följ pilen i det gula fältet.";
    return (game.party ? "Alla! " : "") + gate.def.cue;
  }
  return gate?.def.title ?? "Håll kursen!";
}
export function renderRun(game, state, voice) {
  const running = state === "PLAYING",
    stage = game.stage,
    gate = game.next;
  const reversed = running && game.reversed;
  const hall = running && game.party && !game.interlude;
  $("run-strip").classList.toggle("hall", hall);
  $("audience").hidden = !hall;
  $("practice").hidden = !hall || !game.practiceCall;
  $("countdown").hidden = !running || !game.countdown;
  put("quiet", reversed ? "↑ Stig" : "↓ Sjunk");
  put("loud", reversed ? "↓ Sjunk" : "↑ Stig");
  let target = "";
  if (hall) {
    const call = audience(game, gate, voice);
    if (voice) target = call;
  } else if (
    running &&
    voice &&
    !game.interlude &&
    stage !== "warmup" &&
    (stage !== "mixed" || game.mode !== "classic" || game.finale === "defence")
  ) {
    const y = gate?.center ?? 250;
    if (y < 155 || y > 350) target = y < 155 !== reversed ? "high" : "low";
  }
  const bar = $("voice-status");
  if (bar.dataset.target !== target) bar.dataset.target = target;
  $("run-strip").hidden = !running;
  $("interlude").hidden = !running || !game.interlude;
  $("special").hidden = !running || !game.special || !!game.impact;
  if (!running) {
    put(
      "chapter",
      { PAUSED: "Paus", GAME_OVER: "Studien avbruten", WON: "Doktorsexamen" }[
        state
      ] ?? "INSTITUTIONEN FÖR NÄSTAN FÄRDIGA STUDIER",
    );
    return;
  }
  if (!hall) {
    put("chapter", instruction(game, voice, stage, gate));
    put("cue", cue(game, gate));
  }
  const ch = CHAPTERS[game.chapter];
  if ($("book-part").textContent !== ch.name) {
    put("book-part", ch.name);
    $("book-part").style.backgroundColor = ch.ink;
  }
  $("party-clock").hidden = !game.party;
  if (game.party) put("party-clock", game.remaining + " s");
  const bonus = game.flow
    ? "Flyt ×2 · " + Math.ceil(game.flow) + " s"
    : game.streak + "/3 perfekta";
  put(
    "rewards",
    game.intro ? "Speltid" : (game.footnote ? "¹ +1 liv · " : "") + bonus,
  );
  if (game.interlude) {
    $("congrats").hidden = game.finale !== "celebration";
    $("mail").hidden = game.finale !== "mail";
  }
  const s = game.special;
  if (s) {
    const t = Math.ceil(s.start + (s.started ? 5 : 0) - game.time);
    put("special-title", s.title);
    const help = reversed
      ? voice
        ? "Tyst ↑ · Högt ↓"
        : "Släpp ↑ · Håll ↓"
      : s.active;
    put(
      "special-tip",
      s.started ? help + " · " + t + " s" : s.warning + " om " + t + " s",
    );
    $("special").classList.toggle("warning", !s.started);
    $("special").classList.toggle("upper", game.player.y > 320);
  }
}
