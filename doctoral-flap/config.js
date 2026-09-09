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
  obstacleSpacing: 345,
  firstObstacleDistance: 640,
  calibrationSeconds: 2.5,
});
export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
