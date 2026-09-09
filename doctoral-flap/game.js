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
    this.player = { x: 210, y: 255, vy: 0, r: 18 };
    this.obstacles = [];
    this.bonuses = [];
    this.time = 0;
    this.distance = 0;
    this.score = 0;
    this.total = 0;
    this.passed = 0;
    this.nextSpawn = C.firstObstacleDistance;
    this.flow = 0;
    this.slow = 0;
    this.alive = true;
    this.milestones = new Set();
    this.bag = [];
    this.revisionAt = null;
  }
  resize(width) {
    this.width = width;
    this.player.x = width < 700 ? width * 0.25 : 210;
  }
  get difficulty() {
    return clamp((this.time - 22) / 150, 0, 1);
  }
  movePlayer(dt, level, practice = false) {
    const p = this.player;
    p.vy = clamp(
      (p.vy + (C.gravity - level * C.riseStrength) * dt) * Math.exp(-1.6 * dt),
      -C.maxVelocity,
      C.maxVelocity,
    );
    p.y += p.vy * dt;
    if (practice) {
      if (p.y < 60 || p.y > C.worldHeight - 55) p.vy = 0;
      p.y = clamp(p.y, 60, C.worldHeight - 55);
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
    const d = this.difficulty,
      gap = C.initialGap - (C.initialGap - C.minimumGap) * d;
    const last = this.obstacles.at(-1);
    const center = clamp(
      (last?.base || 255) + (Math.random() - 0.5) * (70 + 100 * d),
      gap / 2 + 55,
      C.worldHeight - gap / 2 - 50,
    );
    const def = this.definition();
    const obstacle = {
      x: this.width + 80,
      w: def.id === "framework" ? 170 : 115,
      base: center,
      center,
      gap,
      phase: Math.random() * 6.28,
      moving: this.time > 42 && this.passed % 3 === 2,
      def,
      passed: false,
    };
    this.obstacles.push(obstacle);
    if (this.passed % 3 === 1 || Math.random() < 0.25)
      this.bonuses.push({
        x: obstacle.x + 45,
        y: center,
        def: BONUSES[Math.floor(Math.random() * BONUSES.length)],
        collected: false,
      });
    this.emit("obstacle", def);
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
    if (this.distance >= this.nextSpawn) {
      this.spawn();
      this.nextSpawn = this.distance + C.obstacleSpacing - this.difficulty * 60;
    }
    const p = this.player;
    for (const o of this.obstacles) {
      o.x -= speed * dt;
      o.center =
        o.base + (o.moving ? Math.sin(this.time * 1.1 + o.phase) * 26 : 0);
      if (!o.passed && o.x + o.w < p.x - p.r) {
        o.passed = true;
        this.passed++;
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
      b.x -= speed * dt;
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
    this.emit("score");
  }
  die(id) {
    this.alive = false;
    this.emit("over", id);
  }
}
