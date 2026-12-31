import { CONFIG as C, clamp } from "./config.js";
import { OBSTACLES, BONUSES, MILESTONES } from "./obstacles.js";
export function circleRect(x, y, r, rect) {
  const nx = clamp(x, rect.x, rect.x + rect.w),
    ny = clamp(y, rect.y, rect.y + rect.h);
  return (x - nx) ** 2 + (y - ny) ** 2 < r * r;
}
export class Game {
  constructor(emit = () => {}) {
    this.emit = emit;
    this.width = C.worldWidth;
    this.reset();
  }
  reset() {
    this.player = { x: this.player?.x ?? 210, y: 255, vy: 0, r: 18 };
    this.obstacles = [];
    this.bonuses = [];
    this.time = 0;
    this.distance = 0;
    this.score = 0;
    this.total = 0;
    this.passed = 0;
    this.gates = 0;
    // Measure crossings from the player, independently of screen width.
    this.nextGate =
      C.baseSpeed * (C.warmupSeconds + C.approachSeconds) + this.player.r;
    this.mixedStart = null;
    this.flow = 0;
    this.slow = 0;
    this.alive = true;
    this.milestones = new Set();
    this.bag = [];
    this.revisionAt = null;
  }
  resize(width) {
    this.width = width;
    // Keep the trailing edge of the flying book in frame on tall phones.
    const x = width < 700 ? Math.max(80, width * 0.25) : 210;
    for (const item of [...this.obstacles, ...this.bonuses]) {
      item.x += x - this.player.x;
    }
    this.player.x = x;
  }
  get stage() {
    if (this.time < C.warmupSeconds) return "warmup";
    if (this.passed < C.guidedPairs * 2)
      return this.passed % 2 ? "low" : "high";
    return "mixed";
  }
  get difficulty() {
    return this.mixedStart === null
      ? 0
      : clamp((this.time - this.mixedStart) / 140, 0, 1);
  }
  movePlayer(dt, level, practice = false) {
    const p = this.player;
    p.vy = clamp(
      (p.vy + (C.gravity - level * C.riseStrength) * dt) * Math.exp(-1.6 * dt),
      -C.maxVelocity,
      C.maxVelocity,
    );
    p.y += p.vy * dt;
    if (practice || this.stage !== "mixed" || this.time - this.mixedStart < 2) {
      // Sustained sound and silence both have a safe resting height while learning.
      if (p.y < 90 || p.y > C.worldHeight - 95) p.vy = 0;
      p.y = clamp(p.y, 90, C.worldHeight - 95);
    }
  }
  definition() {
    const tier =
      this.time < 30 ? 0 : this.time < 70 ? 1 : this.time < 125 ? 2 : 3;
    const eligible = OBSTACLES.filter(
      (o) => o.tier <= tier && !this.bag.includes(o.id),
    );
    if (!eligible.length) {
      this.bag = this.bag.slice(-3);
      return this.definition();
    }
    const priority = eligible.filter((o) => o.tier === tier);
    const pool = priority.length && Math.random() < 0.6 ? priority : eligible;
    const def = pool[Math.floor(Math.random() * pool.length)];
    this.bag.push(def.id);
    return def;
  }
  spawn() {
    const index = this.gates++;
    const guided = index < C.guidedPairs * 2;
    const d = this.difficulty;
    const gap = guided
      ? C.guidedGap
      : C.initialGap - (C.initialGap - C.minimumGap) * d;
    let center = 250;
    if (guided) {
      center = index % 2 === 0 ? C.guidedHigh : C.guidedLow;
    } else if (index > C.guidedPairs * 2) {
      // Start free flight in the middle, then vary height within reach of the last gap.
      const last = this.obstacles.at(-1)?.base ?? 250;
      const reach = 125 - 40 * d;
      center = clamp(
        last + (Math.random() * 2 - 1) * reach,
        gap / 2 + 35,
        C.worldHeight - gap / 2 - 50,
      );
    }
    const def = this.definition();
    const obstacle = {
      x: this.player.x + this.nextGate - this.distance,
      w: guided ? C.guidedWidth : def.id === "framework" ? 170 : 115,
      guided,
      base: center,
      center,
      gap,
      phase: Math.random() * 6.28,
      moving: !guided && this.time > 42 && index % 3 === 2,
      def,
      passed: false,
    };
    this.obstacles.push(obstacle);
    this.nextGate += guided
      ? obstacle.w + 2 * this.player.r + C.approachSeconds * C.baseSpeed
      : C.obstacleSpacing - d * 60;
    if (!guided && (index % 3 === 1 || Math.random() < 0.2))
      this.bonuses.push({
        x: obstacle.x + 45,
        y: center,
        def: BONUSES[Math.floor(Math.random() * BONUSES.length)],
        collected: false,
      });
  }
  addScore(points) {
    this.score = Math.min(100, this.score + points);
    this.total += points;
    for (const [value, title] of MILESTONES)
      if (this.score >= value && !this.milestones.has(value)) {
        this.milestones.add(value);
        this.emit("milestone", { value, title });
      }
    if (this.score >= 100 && this.revisionAt === null) {
      this.score = 100;
      this.revisionAt = this.time + 2;
    }
  }
  update(dt, level) {
    if (!this.alive) return;
    this.time += dt;
    this.flow = Math.max(0, this.flow - dt);
    this.slow = Math.max(0, this.slow - dt);
    this.movePlayer(dt, level);
    const speed =
      (C.baseSpeed + (C.maxSpeed - C.baseSpeed) * this.difficulty) *
      (this.slow ? 0.66 : 1);
    this.distance += speed * dt;
    const p = this.player;
    for (const item of [...this.obstacles, ...this.bonuses])
      item.x -= speed * dt;
    while (p.x + this.nextGate - this.distance <= this.width + 80) this.spawn();
    for (const o of this.obstacles) {
      if (!o.announced && o.x <= p.x + p.r + C.approachSeconds * C.baseSpeed) {
        o.announced = true;
        this.emit("obstacle", o.def);
      }
      o.center =
        o.base +
        (o.moving ? Math.sin(this.time * 1.1 + o.phase) * C.gateTravel : 0);
      if (!o.passed && o.x + o.w < p.x - p.r) {
        o.passed = true;
        this.passed++;
        if (this.passed === C.guidedPairs * 2) this.mixedStart = this.time;
        this.addScore(2);
        this.emit("pass", o);
      }
      const upper = { x: o.x, y: 0, w: o.w, h: o.center - o.gap / 2 },
        lower = {
          x: o.x,
          y: o.center + o.gap / 2,
          w: o.w,
          h: C.worldHeight - o.center - o.gap / 2,
        };
      if (
        !this.flow &&
        (circleRect(p.x, p.y, p.r, upper) || circleRect(p.x, p.y, p.r, lower))
      )
        return this.die(o.def.id);
    }
    for (const b of this.bonuses) {
      if (!b.collected && Math.hypot(p.x - b.x, p.y - b.y) < p.r + 23) {
        b.collected = true;
        if (b.def.effect === "flow") this.flow = 7;
        if (b.def.effect === "slow") this.slow = 7;
        this.addScore(b.def.effect === "points" ? 3 : 1);
        this.emit("bonus", b.def);
      }
    }
    this.obstacles = this.obstacles.filter((o) => o.x + o.w > -30);
    this.bonuses = this.bonuses.filter((b) => b.x > -100 && !b.collected);
    if (p.y - p.r < 0 || p.y + p.r > C.worldHeight - 15) {
      if (this.flow) {
        p.y = clamp(p.y, p.r + 1, C.worldHeight - 16 - p.r);
        p.vy = 0;
      } else return this.die("boundary");
    }
    if (this.revisionAt !== null && this.time >= this.revisionAt) {
      this.score = 93;
      this.revisionAt = null;
      this.emit("revision");
    }
  }
  die(id) {
    this.alive = false;
    this.emit("over", id);
  }
}
