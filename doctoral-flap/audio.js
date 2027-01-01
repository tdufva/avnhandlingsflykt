// Original procedural miniatures. No samples, recordings, external assets or speech.
const parts = [
  {
    tempo: 0.34,
    root: 38,
    notes: [62, 69, 65, 72, 62, 70, 65, 69, 60, 67, 64, 71, 60, 69, 64, 67],
  },
  {
    tempo: 0.32,
    root: 41,
    notes: [65, 72, 69, 64, 67, 72, 0, 69, 65, 72, 69, 64, 67, 0, 65, 0],
  },
  {
    tempo: 0.49,
    root: 35,
    notes: [59, 0, 66, 60, 0, 65, 63, 0, 59, 62, 0, 66, 60, 0, 63, 0],
  },
  {
    tempo: 0.39,
    root: 43,
    notes: [67, 71, 0, 74, 0, 69, 67, 0, 62, 0, 69, 71, 0, 74, 0, 0],
  },
  {
    tempo: 0.25,
    root: 40,
    notes: [64, 71, 76, 71, 64, 72, 76, 72, 66, 73, 78, 73, 66, 74, 78, 74],
  },
  {
    tempo: 0.41,
    root: 36,
    notes: [60, 64, 67, 72, 0, 67, 74, 0, 72, 0, 67, 64, 60, 0, 0, 0],
  },
];
export class AudioEngine {
  constructor(settings) {
    this.settings = settings;
    this.context = null;
    this.mode = "menu";
    this.step = 0;
    this.next = 0;
    this.difficulty = 0;
    this.microphone = false;
    this.silent = false;
    settings.addEventListener("change", () => this.apply());
  }
  async unlock() {
    if (!this.context) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      this.context = new Context();
      this.music = this.context.createGain();
      this.effects = this.context.createGain();
      this.music.connect(this.context.destination);
      this.effects.connect(this.context.destination);
      this.timer = setInterval(() => this.schedule(), 80);
      this.apply();
    }
    await this.context.resume();
  }
  apply() {
    if (!this.context) return;
    const s = this.settings.value,
      t = this.context.currentTime,
      attenuation = this.microphone ? 0.25 : 1;
    for (const [bus, target] of [
      [
        this.music,
        !this.silent && !this.musicPaused && s.musicEnabled
          ? s.musicVolume * 0.24 * attenuation
          : 0,
      ],
      [
        this.effects,
        !this.silent && s.effectsEnabled
          ? s.effectsVolume * 0.4 * attenuation
          : 0,
      ],
    ]) {
      // Mute immediately: calibration must not include the tail of a volume fade.
      if (target === 0) {
        bus.gain.cancelScheduledValues(t);
        bus.gain.setValueAtTime(0, t);
      } else bus.gain.setTargetAtTime(target, t, 0.04);
    }
  }
  scene(mode, { microphone = false, difficulty = 0, chapter = 0 } = {}) {
    this.difficulty = difficulty;
    if (
      this.mode === mode &&
      this.chapter === chapter &&
      this.microphone === microphone
    )
      return;
    if (this.mode !== mode || this.chapter !== chapter) {
      this.step = 0;
      this.next = this.context?.currentTime || 0;
    }
    this.mode = mode;
    this.musicPaused = mode === "mail" || mode === "impact";
    this.microphone = microphone;
    this.chapter = chapter;
    this.silent = ["calibration", "permission", "hidden"].includes(mode);
    this.apply();
  }
  tone(
    frequency,
    time,
    duration,
    bus = this.music,
    type = "sine",
    volume = 0.4,
  ) {
    if (!this.context) return;
    const osc = this.context.createOscillator(),
      gain = this.context.createGain();
    osc.type = type;
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    osc.connect(gain);
    gain.connect(bus);
    osc.start(time);
    osc.stop(time + duration + 0.02);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
  }
  noise(time, duration = 0.1) {
    if (!this.context) return;
    const buffer = this.context.createBuffer(
        1,
        this.context.sampleRate * duration,
        this.context.sampleRate,
      ),
      samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++)
      samples[i] =
        (Math.random() * 2 - 1) * Math.pow(1 - i / samples.length, 3);
    const source = this.context.createBufferSource(),
      filter = this.context.createBiquadFilter(),
      gain = this.context.createGain();
    source.buffer = buffer;
    filter.type = "lowpass";
    filter.frequency.value = 1300;
    gain.gain.value = 0.2;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.effects);
    source.start(time);
    source.onended = () => {
      source.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
  }
  schedule() {
    if (!this.context || this.context.state !== "running" || this.musicPaused)
      return;
    const now = this.context.currentTime;
    if (this.next < now) this.next = now;
    const playing = this.mode === "play" || this.mode === "ceremony",
      part = parts[this.mode === "ceremony" ? 5 : (this.chapter ?? 0)],
      flow = this.mode === "flow";
    const notes = flow
      ? [60, 67, 71, 74, 71, 67, 64, 67]
      : playing
        ? part.notes
        : [62, 69, 74, 65, 69, 0, 64, 0, 60, 67, 72, 64, 67, 0, 65, 0];
    while (this.next < now + 0.15) {
      const n = notes[this.step % notes.length];
      if (!this.silent && this.settings.value.musicEnabled) {
        if (n)
          this.tone(
            440 * 2 ** ((n - 69) / 12),
            this.next,
            flow ? 1.1 : 0.65,
            this.music,
            playing && [1, 4, 5].includes(this.chapter) ? "triangle" : "sine",
            0.45,
          );
        if (this.step % 4 === 0)
          this.tone(
            440 * 2 ** (((playing ? part.root : 43) - 69) / 12),
            this.next,
            1.2,
            this.music,
            "triangle",
            0.12,
          );
        if (playing && this.step % 2 === 1)
          this.tone(1700, this.next, 0.025, this.music, "triangle", 0.05);
      }
      this.step++;
      this.next += playing ? part.tempo - this.difficulty * 0.055 : 0.48;
    }
  }
  effect(kind) {
    if (!this.context || this.silent || !this.settings.value.effectsEnabled)
      return;
    const t = this.context.currentTime,
      b = this.effects;
    if (kind === "countdown" || kind === "continue") {
      this.tone(kind === "countdown" ? 490 : 980, t, 0.16, b, "triangle", 0.4);
    } else if (["pass", "paper", "restart", "supervisor"].includes(kind)) {
      this.noise(t, kind === "supervisor" ? 0.2 : 0.09);
      this.tone(650, t, 0.035, b, "triangle", 0.14);
    } else if (kind === "collision") {
      this.noise(t, 0.45);
      this.tone(85, t, 0.3, b, "triangle", 0.8);
      [146.83, 174.61, 220].forEach((f) =>
        this.tone(f, t + 0.22, 1, b, "sine", 0.25),
      );
    } else if (["ceremony", "article", "grant"].includes(kind)) {
      [261.63, 329.63, 392, 523.25].forEach((f, i) =>
        this.tone(f, t + i * 0.07, 0.85, b, "triangle", 0.3),
      );
    } else if (kind === "knit") {
      this.tone(1800, t, 0.04, b, "triangle", 0.18);
      this.tone(1400, t + 0.13, 0.04, b, "triangle", 0.18);
    } else if (kind === "coffee") {
      this.tone(1700, t, 0.2, b, "sine", 0.3);
      this.tone(2200, t + 0.08, 0.3, b, "sine", 0.2);
    } else if (kind === "sync") {
      [800, 1000, 800].forEach((f, i) =>
        this.tone(f, t + i * 0.1, 0.12, b, "sine", 0.18),
      );
    } else {
      this.tone(440, t, 0.14, b, "sine", 0.3);
      this.tone(kind === "revision" ? 110 : 415, t + 0.18, 0.6, b, "sine", 0.3);
    }
  }
  async dispose() {
    clearInterval(this.timer);
    await this.context?.close();
  }
}
