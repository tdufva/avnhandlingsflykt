// The root keeps calibration, the game and the results in one presentation.
const root = document.documentElement;
const button = document.getElementById("fullscreen");
const label = button.querySelector("span");
const icon = button.querySelector("path");
const expand = icon.getAttribute("d");
let fallback = false;
let busy = false;
const native = () =>
  (document.fullscreenElement || document.webkitFullscreenElement) === root;
export function projecting() {
  return native() || fallback;
}

function refresh() {
  const active = projecting();
  root.classList.toggle("projecting", active);
  button.setAttribute("aria-pressed", String(active));
  label.textContent = active ? "Avsluta helskärm" : "Helskärm";
  icon.setAttribute(
    "d",
    active ? "M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6" : expand,
  );
  button.title = label.textContent + " (F)";
  if (document.body.dataset.screen === "PLAYING") {
    document.getElementById("game").focus({ preventScroll: true });
  }
  if (active) window.scrollTo(0, 0);
}

export async function toggleScreen() {
  if (busy || button.hidden) return;
  busy = true;
  try {
    if (native()) {
      await (document.exitFullscreen || document.webkitExitFullscreen).call(
        document,
      );
    } else if (fallback) {
      fallback = false;
    } else {
      const request = root.requestFullscreen || root.webkitRequestFullscreen;
      if (request) await request.call(root);
      else fallback = true;
    }
  } catch {
    // Embedded browsers can deny native fullscreen. Fit the available window.
    fallback = !native();
  } finally {
    busy = false;
    refresh();
  }
}

export function screenControls(party, inGame) {
  if (!party && projecting()) toggleScreen();
  button.hidden = !party;
  document.body.classList.toggle("party", party);
  const anchor = document.getElementById(inGame ? "pause" : "start-settings");
  if (button.nextElementSibling !== anchor) anchor.before(button);
}
button.addEventListener("click", toggleScreen);
document.addEventListener("fullscreenchange", refresh);
document.addEventListener("webkitfullscreenchange", refresh);
refresh();
