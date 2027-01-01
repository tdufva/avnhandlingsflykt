const KEY = "avhandlingsflykt.settings.v1";
const defaults = {
  attempted: false,
  deviceId: "",
  sensitivity: 1,
  musicEnabled: true,
  effectsEnabled: true,
  musicVolume: 0.22,
  effectsVolume: 0.35,
  controlMode: "microphone",
};
export class Settings extends EventTarget {
  constructor() {
    super();
    this.value = { ...defaults };
    this.bestValue = 0;
    try {
      this.bestValue = this.limit(
        Number(localStorage.getItem("avhandlingsflykt.best")),
        0,
        100,
        0,
      );
    } catch {}
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || "{}");
      for (const key of Object.keys(defaults))
        if (typeof saved[key] === typeof defaults[key])
          this.value[key] = saved[key];
    } catch {
      /* Private browsing may disable storage. */
    }
    this.value.sensitivity = this.limit(this.value.sensitivity, 0.4, 2.5, 1);
    this.value.musicVolume = this.limit(this.value.musicVolume, 0, 1, 0.22);
    this.value.effectsVolume = this.limit(this.value.effectsVolume, 0, 1, 0.35);
    if (!["microphone", "keyboard"].includes(this.value.controlMode))
      this.value.controlMode = "microphone";
  }
  limit(n, min, max, fallback) {
    return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
  }
  set(key, value) {
    this.value[key] = value;
    try {
      localStorage.setItem(KEY, JSON.stringify(this.value));
    } catch {}
    this.dispatchEvent(new CustomEvent("change", { detail: { key, value } }));
  }
  best(score = 0) {
    if (score > this.bestValue) {
      this.bestValue = score;
      try {
        localStorage.setItem("avhandlingsflykt.best", String(score));
      } catch {}
    }
    return this.bestValue;
  }
}
