import { CONFIG, HOVER, clamp } from "./config.js";
export class Microphone extends EventTarget {
  constructor() {
    super();
    this.stream = null;
    this.context = null;
    this.analyser = null;
    this.raw = 0;
    this.level = 0;
    this.name = "inte ansluten";
    this.deviceId = "";
    this.generation = 0;
    this.calibration = null;
    this.onDevices = () => this.refresh();
    navigator.mediaDevices?.addEventListener?.("devicechange", this.onDevices);
  }
  get active() {
    return !!this.stream?.getAudioTracks().some((t) => t.readyState === "live");
  }
  async refresh() {
    try {
      const devices = await navigator.mediaDevices?.enumerateDevices();
      this.devices = (devices || []).filter((d) => d.kind === "audioinput");
      if (
        devices &&
        this.active &&
        this.deviceId &&
        !this.devices.some((d) => d.deviceId === this.deviceId)
      ) {
        this.release();
        this.dispatchEvent(new Event("disconnected"));
      }
      this.dispatchEvent(new Event("devices"));
    } catch {
      this.devices = [];
      this.dispatchEvent(new Event("devices"));
    }
  }
  async start(deviceId = "") {
    const generation = ++this.generation;
    if (!navigator.mediaDevices?.getUserMedia)
      throw new Error(
        "Mikrofonen behöver HTTPS eller localhost och en webbläsare med mikrofonstöd.",
      );
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!this.context) this.context = new AudioContext();
    await this.context.resume();
    if (generation !== this.generation) return false;
    // Stop the previous hardware input before opening a replacement, including on Safari.
    this.release();
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          ...(deviceId ? { deviceId: { exact: deviceId } } : {}),
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: false,
        },
        video: false,
      });
    } catch (error) {
      if (generation === this.generation)
        this.dispatchEvent(new Event("inactive"));
      throw error;
    }
    if (generation !== this.generation) {
      stream.getTracks().forEach((t) => t.stop());
      return false;
    }
    try {
      this.stream = stream;
      this.source = this.context.createMediaStreamSource(stream);
      this.filter = this.context.createBiquadFilter();
      this.filter.type = "highpass";
      this.filter.frequency.value = 100;
      this.analyser = this.context.createAnalyser();
      this.analyser.fftSize = 2048;
      this.source.connect(this.filter);
      this.filter.connect(this.analyser);
      // Deliberately no connection from any microphone node to context.destination.
      this.samples = new Float32Array(this.analyser.fftSize);
      this.level = 0;
      this.calibration = null;
      const track = stream.getAudioTracks()[0];
      this.name = track.label || "Vald mikrofon";
      this.deviceId = track.getSettings().deviceId || deviceId;
      track.addEventListener("ended", () => {
        if (this.stream === stream) {
          this.release();
          this.dispatchEvent(new Event("disconnected"));
          this.refresh();
        }
      });
      await this.refresh();
      if (generation !== this.generation || !this.active) return false;
      this.dispatchEvent(new Event("active"));
      return true;
    } catch (error) {
      this.release();
      throw error;
    }
  }
  release() {
    this.stream?.getTracks().forEach((t) => t.stop());
    this.source?.disconnect();
    this.filter?.disconnect();
    this.analyser?.disconnect();
    this.stream = null;
    this.source = null;
    this.filter = null;
    this.analyser = null;
    this.level = 0;
    this.raw = 0;
    this.name = "inte ansluten";
  }
  stop() {
    ++this.generation;
    this.release();
    this.dispatchEvent(new Event("inactive"));
  }
  sample(dt, sensitivity = 1) {
    if (!this.analyser) return (this.level = 0);
    this.analyser.getFloatTimeDomainData(this.samples);
    this.raw = Math.sqrt(
      this.samples.reduce((sum, v) => sum + v * v, 0) / this.samples.length,
    );
    const c = this.calibration || { quiet: 0.003, normal: 0.035, loud: 0.12 };
    const value = Math.max(0, (this.raw - c.quiet) * sensitivity);
    const normal = Math.max(0.003, c.normal - c.quiet),
      loud = Math.max(normal * 1.3, c.loud - c.quiet);
    const target =
      value <= normal
        ? (value / normal) * HOVER
        : HOVER + ((value - normal) / (loud - normal)) * (1 - HOVER);
    this.level +=
      (clamp(target, 0, 1) - this.level) *
      (1 - Math.exp(-dt / CONFIG.micSmoothing));
    return this.level;
  }
  calibrate(quiet, normal, loud) {
    this.calibration = {
      quiet: Math.max(0.0003, quiet * 1.25),
      normal: Math.max(normal, quiet * 1.25 + 0.004),
      loud: Math.max(loud, normal * 1.5, quiet * 1.25 + 0.012),
    };
    return normal > quiet * 1.5 && normal > 0.002;
  }
  async dispose() {
    this.stop();
    navigator.mediaDevices?.removeEventListener?.(
      "devicechange",
      this.onDevices,
    );
    await this.context?.close();
  }
}
