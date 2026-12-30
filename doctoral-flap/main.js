import { Settings } from "./settings.js";
import { Microphone } from "./microphone.js";
import { AudioEngine } from "./audio.js";
import { Game } from "./game.js";
import { Renderer } from "./renderer.js";
import { CONFIG, HOVER, clamp } from "./config.js";
import { ENDINGS } from "./obstacles.js";
const $ = (id) => document.getElementById(id);
const settings = new Settings(),
  mic = new Microphone(),
  audio = new AudioEngine(settings);
let state = "START",
  returnState = "START",
  held = false,
  last = 0,
  noticeUntil = 0,
  calStep = 0,
  calRunning = false,
  calElapsed = 0,
  calSamples = [],
  calValues = [],
  requestId = 0;
const panels = {
  START: "start",
  SETTINGS: "settings",
  MICROPHONE_PERMISSION: "permission",
  CALIBRATION: "calibration",
  READY: "ready",
  PAUSED: "pause",
  GAME_OVER: "over",
};
const game = new Game(event),
  renderer = new Renderer($("game"), game);
$("voice-status").style.setProperty("--hover", `${HOVER * 100}%`);
const shortScore = matchMedia("(max-width: 700px)");
shortScore.addEventListener("change", updateScore);
function announce(text, seconds = 4) {
  $("announcement").textContent = text;
  $("announcement").classList.add("visible");
  noticeUntil = performance.now() + seconds * 1000;
}
function updateScore() {
  $("score").textContent =
    (shortScore.matches ? "" : "Avhandlingsframsteg: ") + game.score + " %";
  $("record").textContent = `Personbästa ${settings.best(game.score)} %`;
}
function updateChapter() {
  const voice = settings.value.controlMode === "microphone";
  const stage = state === "PLAYING" ? game.stage : "";
  const target = voice && (stage === "high" || stage === "low") ? stage : "";
  const bar = $("voice-status");
  if (bar.dataset.target !== target) bar.dataset.target = target;
  let text = "INSTITUTIONEN FÖR NÄSTAN FÄRDIGA STUDIER";
  if (state === "PLAYING") {
    const round = `${Math.floor(game.passed / 2) + 1}/${CONFIG.guidedPairs}`;
    switch (stage) {
      case "warmup":
        text = `Uppvärmning · ${Math.ceil(CONFIG.warmupSeconds - game.time)} s kvar`;
        break;
      case "high":
        text = `↑ Flyg högt · ${voice ? "Prata högt" : "Håll inne"} · ${round}`;
        break;
      case "low":
        text = `↓ Flyg lågt · ${voice ? "Var tyst" : "Släpp"} · ${round}`;
        break;
      case "mixed":
        text =
          game.time - game.mixedStart < 3
            ? "↑ Till mitten · Fri flygning"
            : "Fri flygning · Sikta på luckorna";
    }
  } else if (state === "PAUSED") text = "Paus";
  else if (state === "GAME_OVER") text = "Studien avbruten";
  if ($("chapter").textContent !== text) $("chapter").textContent = text;
}
function event(type, data) {
  if (["pass", "bonus", "revision"].includes(type)) updateScore();
  if (type === "pass") audio.effect("pass");
  if (type === "obstacle") audio.effect(data.sound);
  if (type === "bonus") {
    announce(
      `${data.title}${data.effect === "flow" ? " · 7 sekunder osårbart flyt" : data.effect === "slow" ? " · 7 sekunder andrum" : " · +3 %"}`,
    );
    audio.effect(data.sound);
  }
  if (type === "milestone") {
    announce(`${data.value} % — ${data.title}`);
    audio.effect([55, 99].includes(data.value) ? "ceremony" : "pass");
  }
  if (type === "revision") {
    announce("Handledaren har några små kommentarer. Tillbaka till 93 %.", 5);
    audio.effect("revision");
  }
  if (type === "over") {
    $("over-title").textContent =
      ENDINGS[data] || "Det här kräver nog en ny forskningsdesign.";
    $("over-result").textContent =
      `Avhandlingsframsteg: ${game.score} % · ${game.passed} hinder passerade · ${Math.floor(game.time)} sekunder i akademin.`;
    $("over-record").textContent =
      `Personbästa: ${settings.best(game.score)} %. Det räknas också som ett resultat.`;
    audio.effect("collision");
    transition("GAME_OVER");
    updateScore();
  }
}
function audioScene() {
  audio.scene(
    document.hidden
      ? "hidden"
      : state === "CALIBRATION"
        ? "calibration"
        : state === "MICROPHONE_PERMISSION"
          ? "permission"
          : state === "PLAYING"
            ? game.flow
              ? "flow"
              : "play"
            : "menu",
    { microphone: mic.active, difficulty: game.difficulty },
  );
}
function transition(next) {
  state = next;
  held = false;
  document.body.dataset.screen = next;
  document.body.classList.toggle(
    "playing",
    ["PLAYING", "PAUSED", "GAME_OVER"].includes(next) ||
      (next === "SETTINGS" && returnState === "PAUSED"),
  );
  for (const [s, id] of Object.entries(panels))
    $(`${id}-panel`).hidden = s !== next;
  $("overlay").hidden = next === "PLAYING";
  $("pause").hidden = next !== "PLAYING";
  $("start-settings").disabled =
    next === "MICROPHONE_PERMISSION" || next === "SETTINGS";
  $("record").hidden = document.body.classList.contains("playing");
  $("score").hidden = !$("record").hidden;
  updateChapter();
  updateMeterVisibility();
  audioScene();
  requestAnimationFrame(() => {
    renderer.resize();
    const panel = panels[next] && $(`${panels[next]}-panel`);
    if (["PLAYING", "READY", "CALIBRATION"].includes(next))
      $("game-shell").scrollIntoView({ block: "nearest" });
    if (next === "START") return;
    if (panel && next !== "READY")
      panel
        .querySelector("button:not([disabled])")
        ?.focus({ preventScroll: true });
    else $("game").focus({ preventScroll: true });
  });
}
function fallback(message) {
  settings.set("controlMode", "keyboard");
  mic.stop();
  syncSettings();
  announce(
    message || "Ingen mikrofon? Ingen fara. Akademin har alltid en reservplan.",
    7,
  );
  $("settings-status").textContent =
    message ||
    "Mikrofonen kunde inte startas. Tangentbord / touch är nu aktiverat.";
  if (state === "START")
    $("start-status").textContent = "Ingen mikrofon. Du kan spela utan.";
}
async function connectMicrophone({
  calibrate = true,
  deviceId = settings.value.deviceId,
} = {}) {
  const id = ++requestId;
  const origin = state;
  setMicBusy(true);
  const preview = origin === "START" && !calibrate;
  if (preview)
    $("start-status").textContent = "Tillåt mikrofonen i webbläsaren.";
  else if (origin !== "SETTINGS") transition("MICROPHONE_PERMISSION");
  try {
    await audio.unlock();
    if (id !== requestId) return;
    let started;
    try {
      started = await mic.start(deviceId);
    } catch (error) {
      if (
        id !== requestId ||
        !deviceId ||
        !["NotFoundError", "OverconstrainedError"].includes(error.name)
      )
        throw error;
      settings.set("deviceId", "");
      started = await mic.start();
      if (started)
        announce("Den valda mikrofonen saknas. Standardmikrofonen används.");
    }
    if (id !== requestId || !started) return;
    settings.set("deviceId", mic.deviceId);
    settings.set("controlMode", "microphone");
    syncSettings();
    devicesChanged();
    if (preview) $("game-shell").scrollIntoView({ block: "nearest" });
    if (calibrate) startCalibration();
    else {
      $("settings-status").textContent =
        "Mikrofonen är ansluten. Prata och följ mätaren. Kalibrera gärna innan du spelar.";
      audioScene();
    }
  } catch (error) {
    if (id !== requestId) return;
    fallback(
      error.name === "NotAllowedError"
        ? "Ingen mikrofon? Ingen fara. Akademin har alltid en reservplan."
        : error.name === "NotFoundError" ||
            error.name === "OverconstrainedError"
          ? "Mikrofonen hittades inte. Välj en annan i Inställningar, eller spela med tangentbord / touch."
          : "Mikrofonen kunde inte startas. Kontrollera webbläsarens behörighet och att ingen annan app använder den.",
    );
    if (origin !== "SETTINGS" && !preview) ready();
  } finally {
    if (id === requestId) setMicBusy(false);
  }
}
function setMicBusy(busy) {
  for (const id of [
    "test-mic",
    "microphone",
    "recalibrate",
    "start-microphone",
    "start-mic",
  ])
    $(id).disabled = busy;
  if (state === "START") {
    $("start-settings").disabled = busy;
    $("preview-mic").textContent = busy
      ? "Avbryt"
      : mic.active
        ? "Avsluta test"
        : "Testa mikrofon";
  }
}
function ready() {
  game.reset();
  updateScore();
  $("ready-instruction").textContent =
    settings.value.controlMode === "microphone"
      ? "Kalibreringen är klar. Prata normalt för att sväva, högre för att stiga."
      : "Håll mellanslag, ↑ eller spelytan nedtryckt för att stiga. Släpp för att sjunka.";
  transition("READY");
}
const instructions = [
  "Var tyst i två sekunder.",
  "Prata med normal röst.",
  "Nu får du låta som när Reviewer 2 skickar tillbaka artikeln.",
];
function startCalibration() {
  calStep = 0;
  calValues = [];
  calRunning = false;
  transition("CALIBRATION");
  renderCalibration();
}
function renderCalibration() {
  $("calibration-step").textContent = `STEG ${calStep + 1} AV 3`;
  $("calibration-instruction").textContent = instructions[calStep];
  $("calibration-progress").value = 0;
  $("calibration-next").textContent = "Börja mäta";
  $("calibration-next").disabled = false;
}
function sampleCalibration(dt) {
  if (!calRunning) return;
  calElapsed += dt;
  calSamples.push(mic.raw);
  $("calibration-progress").value = clamp(
    calElapsed / CONFIG.calibrationSeconds,
    0,
    1,
  );
  if (calElapsed >= CONFIG.calibrationSeconds) {
    calRunning = false;
    const sorted = calSamples.sort((a, b) => a - b);
    calValues.push(
      sorted[Math.floor(sorted.length * (calStep === 0 ? 0.8 : 0.65))] || 0,
    );
    calStep++;
    if (calStep < 3) renderCalibration();
    else {
      const good = mic.calibrate(...calValues);
      ready();
      if (!good)
        announce(
          "Rösten hördes svagt. Höj känsligheten eller kalibrera om i Inställningar.",
          7,
        );
    }
  }
}
function devicesChanged() {
  const inputs = (mic.devices ?? []).filter((device) => device.deviceId);
  for (const select of [$("microphone"), $("start-microphone")]) {
    select.replaceChildren(new Option("Standardmikrofon", ""));
    inputs.forEach((device, i) => {
      select.add(
        new Option(device.label || `Mikrofon ${i + 1}`, device.deviceId),
      );
    });
    select.value = mic.active ? mic.deviceId : settings.value.deviceId;
    if (select.selectedIndex < 0) select.value = "";
  }
  if (
    !mic.active &&
    inputs.some((d) => d.label) &&
    $("start-microphone").value !== settings.value.deviceId
  )
    settings.set("deviceId", "");
  updateActiveMic();
}
function updateMeterVisibility() {
  $("voice-status").hidden =
    !(state === "START" && mic.active) &&
    !["PLAYING", "PAUSED", "READY"].includes(state);
}
function updateActiveMic() {
  document
    .querySelectorAll(".active-mic")
    .forEach((el) => (el.textContent = `Aktiv mikrofon: ${mic.name}`));
  $("preview-mic").textContent = mic.active ? "Avsluta test" : "Testa mikrofon";
  $("start-status").textContent = mic.active
    ? `Aktiv mikrofon: ${mic.name}. Prova att prata.`
    : mic.devices?.some((d) => d.label)
      ? "10 sekunders uppvärmning ingår."
      : "Testa mikrofonen för att se enhetsnamnen.";
  updateMeterVisibility();
  audioScene();
}
mic.addEventListener("devices", devicesChanged);
mic.addEventListener("active", updateActiveMic);
mic.addEventListener("inactive", updateActiveMic);
mic.addEventListener("disconnected", () => {
  fallback(
    "Mikrofonen kopplades från. Akademin byter metod: tangentbord / touch är aktiverat.",
  );
  if (state === "PLAYING") transition("PAUSED");
  if (["CALIBRATION", "MICROPHONE_PERMISSION"].includes(state)) ready();
});
function syncSettings() {
  const s = settings.value;
  const gain = s.sensitivity.toFixed(2).replace(".", ",") + "×";
  for (const id of ["sensitivity", "start-sensitivity"]) {
    $(id).value = s.sensitivity;
    $(id + "-value").textContent = gain;
  }
  for (const key of ["music", "effects"]) {
    $(`${key}-enabled`).value = String(s[key + "Enabled"]);
    $(`${key}-volume`).value = s[key + "Volume"];
    $(`${key}-volume-value`).textContent =
      Math.round(s[key + "Volume"] * 100) + " %";
  }
  for (const slider of document.querySelectorAll('input[type="range"]')) {
    const fraction = (slider.value - slider.min) / (slider.max - slider.min);
    slider.style.setProperty("--position", `${100 * fraction}%`);
  }
  $("control-mode").value = s.controlMode;
  $("mode-label").textContent =
    s.controlMode === "microphone" ? "DIN RÖST" : "TANGENTBORD / TOUCH";
  $("level-label").textContent =
    s.controlMode === "microphone" ? "Känslighet " + gain : "Håll för lyft";
  $("live-meter").parentElement.setAttribute(
    "aria-label",
    s.controlMode === "microphone" ? "Mikrofonnivå" : "Lyftkraft",
  );
  $("start-mic").classList.toggle("primary", s.controlMode === "microphone");
  $("start-mic").classList.toggle("secondary", s.controlMode !== "microphone");
  $("start-keyboard").classList.toggle("primary", s.controlMode === "keyboard");
  $("start-keyboard").classList.toggle(
    "secondary",
    s.controlMode !== "keyboard",
  );
}
function openSettings() {
  if (state === "MICROPHONE_PERMISSION") return;
  returnState = state === "PLAYING" ? "PAUSED" : state;
  calRunning = false;
  transition("SETTINGS");
  syncSettings();
  mic.refresh();
}
async function closeSettings() {
  if ($("test-mic").disabled) {
    ++requestId;
    setMicBusy(false);
    mic.stop();
    settings.set("controlMode", "keyboard");
    syncSettings();
  }
  if (
    settings.value.controlMode === "microphone" &&
    !mic.active &&
    returnState !== "START"
  ) {
    await connectMicrophone();
    return;
  }
  if (returnState === "CALIBRATION") {
    if (mic.active) startCalibration();
    else ready();
    return;
  }
  if (returnState === "READY") {
    ready();
    return;
  }
  transition(returnState);
  if (returnState === "START") {
    mic.stop();
    audioScene();
  }
}
async function home() {
  ++requestId;
  setMicBusy(false);
  mic.stop();
  game.reset();
  updateScore();
  transition("START");
}
for (const id of [
  "start-settings",
  "pause-settings",
  "ready-settings",
  "calibration-settings",
])
  $(id).addEventListener("click", openSettings);
$("settings-close").addEventListener("click", closeSettings);
$("start-microphone").addEventListener("change", (e) => {
  if (mic.active)
    connectMicrophone({ calibrate: false, deviceId: e.target.value });
  else {
    settings.set("deviceId", e.target.value);
    $("microphone").value = e.target.value;
  }
});
$("preview-mic").addEventListener("click", () => {
  if (mic.active || $("start-mic").disabled) {
    ++requestId;
    mic.stop();
    setMicBusy(false);
    devicesChanged();
  } else connectMicrophone({ calibrate: false });
});
$("start-mic").addEventListener("click", () =>
  mic.active ? startCalibration() : connectMicrophone(),
);
$("start-keyboard").addEventListener("click", async () => {
  ++requestId;
  setMicBusy(false);
  settings.set("controlMode", "keyboard");
  mic.stop();
  syncSettings();
  await audio.unlock();
  ready();
});
$("permission-cancel").addEventListener("click", () => {
  ++requestId;
  setMicBusy(false);
  fallback();
  ready();
});
$("calibration-next").addEventListener("click", () => {
  calRunning = true;
  calElapsed = 0;
  calSamples = [];
  $("calibration-next").disabled = true;
  $("calibration-next").textContent = "Mäter…";
});
$("test-mic").addEventListener("click", () =>
  connectMicrophone({ calibrate: false }),
);
$("recalibrate").addEventListener("click", () =>
  mic.active ? startCalibration() : connectMicrophone(),
);
$("microphone").addEventListener("change", () =>
  connectMicrophone({ calibrate: false, deviceId: $("microphone").value }),
);
for (const id of ["sensitivity", "start-sensitivity"]) {
  $(id).addEventListener("input", (e) => {
    settings.set("sensitivity", Number(e.target.value));
    syncSettings();
  });
}
for (const key of ["music", "effects"]) {
  $(`${key}-enabled`).addEventListener("change", (e) => {
    audio.unlock().catch(() => {});
    settings.set(key + "Enabled", e.target.value === "true");
    if (key === "effects" && e.target.value === "true") audio.effect("pass");
  });
  $(`${key}-volume`).addEventListener("input", (e) => {
    settings.set(key + "Volume", Number(e.target.value));
    syncSettings();
  });
}
$("control-mode").addEventListener("change", (e) => {
  settings.set("controlMode", e.target.value);
  if (e.target.value === "keyboard") {
    ++requestId;
    setMicBusy(false);
    mic.stop();
  }
  syncSettings();
  audioScene();
});
function begin() {
  game.reset();
  updateScore();
  audio.effect("restart");
  transition("PLAYING");
}
$("begin").addEventListener("click", begin);
$("restart").addEventListener("click", () =>
  settings.value.controlMode === "microphone" && !mic.active
    ? connectMicrophone()
    : begin(),
);
$("pause").addEventListener("click", () => transition("PAUSED"));
$("resume").addEventListener("click", () => transition("PLAYING"));
for (const id of ["over-home", "pause-home"])
  $(id).addEventListener("click", home);
function isForm(target) {
  return (
    target instanceof Element &&
    !!target.closest("button,input,select,a,textarea")
  );
}
document.addEventListener("keydown", (e) => {
  if (["Escape", "KeyP"].includes(e.code) && !e.repeat) {
    if (state === "PLAYING") transition("PAUSED");
    else if (state === "PAUSED") transition("PLAYING");
    else if (state === "SETTINGS" && e.code === "Escape") closeSettings();
    return;
  }
  if (isForm(e.target)) return;
  if (
    ["Space", "ArrowUp"].includes(e.code) &&
    ["PLAYING", "READY"].includes(state)
  ) {
    e.preventDefault();
    held = true;
  }
});
document.addEventListener("keyup", (e) => {
  if (["Space", "ArrowUp"].includes(e.code)) held = false;
});
$("stage").addEventListener("pointerdown", (e) => {
  if (isForm(e.target) || !["PLAYING", "READY"].includes(state)) return;
  held = true;
  $("game").focus({ preventScroll: true });
  $("stage").setPointerCapture(e.pointerId);
  e.preventDefault();
});
for (const name of ["pointerup", "pointercancel", "lostpointercapture"])
  $("stage").addEventListener(name, () => (held = false));
window.addEventListener("blur", () => {
  held = false;
  if (state === "PLAYING") transition("PAUSED");
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    held = false;
    if (state === "PLAYING") transition("PAUSED");
    if (state === "CALIBRATION") {
      calRunning = false;
      renderCalibration();
    }
  }
  audioScene();
});
window.addEventListener("pagehide", () => {
  ++requestId;
  mic.stop();
  audio.scene("hidden");
});
new ResizeObserver(() => renderer.resize()).observe($("stage"));
function frame(now) {
  const dt = Math.min((now - last) / 1000 || 0.016, 0.04);
  last = now;
  const level = mic.sample(dt, settings.value.sensitivity),
    control =
      settings.value.controlMode === "microphone" ? level : held ? 0.85 : 0;
  const meter = mic.active
    ? level
    : settings.value.controlMode === "keyboard"
      ? control
      : 0;
  const percent = Math.round(meter * 100);
  $("live-meter").style.transform = `scaleX(${meter})`;
  if (
    $("live-meter").parentElement.getAttribute("aria-valuenow") !==
    String(percent)
  ) {
    $("live-meter").parentElement.setAttribute("aria-valuenow", percent);
    $("level-percent").textContent = percent + " %";
  }
  $("test-meter").style.width = `${level * 100}%`;
  $("calibration-meter").style.width = `${clamp(mic.raw * 500, 0, 100)}%`;
  if (state === "CALIBRATION") sampleCalibration(dt);
  if (state === "PLAYING") {
    game.update(dt, control);
    updateChapter();
    audioScene();
  }
  if (state === "READY") game.movePlayer(dt, control, true);
  renderer.draw(state, control, dt);
  if (now > noticeUntil) $("announcement").classList.remove("visible");
  requestAnimationFrame(frame);
}
syncSettings();
updateScore();
mic.refresh();
transition("START");
requestAnimationFrame(frame);
