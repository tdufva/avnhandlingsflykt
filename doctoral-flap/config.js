export const CONFIG = Object.freeze({
  worldWidth: 1100,
  worldHeight: 510,
  gravity: 420,
  riseStrength: 1000,
  maxVelocity: 250,
  micSmoothing: 0.12,
  baseSpeed: 105,
  maxSpeed: 205,
  initialGap: 285,
  minimumGap: 182,
  gateTravel: 26,
  obstacleSpacing: 345,
  warmupSeconds: 10,
  guidedPairs: 3,
  approachSeconds: 3,
  guidedWidth: 100,
  guidedGap: 194,
  guidedHigh: 125,
  guidedLow: 370,
  calibrationSeconds: 2.5,
});
export const HOVER = CONFIG.gravity / CONFIG.riseStrength;
export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
