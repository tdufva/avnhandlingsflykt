import { CONFIG as C, HOVER, clamp } from "./config.js";
import { OBSTACLES, BONUSES, MILESTONES } from "./obstacles.js";
import {
  CHAPTERS,
  DEFENCE,
  FOOTNOTE,
  PARTY_SECONDS,
  SETBACKS,
  SPECIALS,
  VOICE_GATES,
  drawCard,
  mixedCue,
} from "./story.js";

export function circleRect(x, y, r, rect) {
  const nx = clamp(x, rect.x, rect.x + rect.w),
    ny = clamp(y, rect.y, rect.y + rect.h);
  return (x - nx) ** 2 + (y - ny) ** 2 < r * r;
}
const guidedCount = C.guidedPairs * 2;
const practiceSeconds = 2 * C.practiceCueSeconds;
const epsilon = 1e-8;
// Karonka runs on a fixed clock, including the mock e-mail and the three questions.
const partyDraft = 65,
  partyDefence = 78;
export class Game {
  constructor(emit = () => {}) {
    this.emit = emit;
    this.width = C.worldWidth;
    this.reset();
  }
  reset(mode = this.mode ?? "classic", skip = false) {
    this.mode = mode;
    this.player = { x: this.player?.x ?? 210, y: 255, vy: 0, r: 18 };
    this.obstacles = [];
    this.bonuses = [];
    this.startTime = skip && !this.party ? C.warmupSeconds : 0;
    this.time = this.startTime;
    this.distance = 0;
    this.score = 0;
    this.total = 0;
    this.passed = 0;
    this.gates = 0;
    this.nextGate =
      C.baseSpeed * (C.warmupSeconds - this.startTime + C.approachSeconds) +
      this.player.r;
    this.mixedStart = null;
    this.flow = this.slow = this.coffee = this.grace = 0;
    this.intro = this.party ? { age: 0, matched: null } : null;
    this.impact = null;
    this.streak = this.perfects = this.misses = this.defended = 0;
    this.footnote = false;
    this.alive = true;
    this.finale = null;
    this.phaseAt = 0;
    this.milestones = new Set();
    this.bag = [];
    this.specialDeck = [];
    this.special = null;
    this.nextSpecial = 38;
    this.reaction = null;
    this.nextThought = 4;
    this.lastChapter = 0;
  }
  resize(width) {
    this.width = width;
    const x = width < 700 ? Math.max(80, width * 0.25) : 210;
    for (const item of [...this.obstacles, ...this.bonuses])
      item.x += x - this.player.x;
    this.player.x = x;
  }
  get party() {
    return this.mode === "party";
  }
  get won() {
    return this.finale === "won";
  }
  get interlude() {
    return this.finale === "celebration" || this.finale === "mail";
  }
  get chapter() {
    return CHAPTERS.findLastIndex((c) => this.score >= c.from);
  }
  get elapsed() {
    return this.time - this.startTime;
  }
  get remaining() {
    return Math.max(0, Math.ceil(PARTY_SECONDS - this.time));
  }
  get next() {
    return this.obstacles.find((o) => !o.passed);
  }
  get countdown() {
    const pause = this.intro ?? this.impact;
    if (!pause) return 0;
    const delay = this.intro ? practiceSeconds : C.impactSeconds;
    const elapsed = pause.age + epsilon - delay;
    return elapsed < 0
      ? 0
      : Math.max(0, Math.ceil(C.countdownSeconds - elapsed));
  }
  get practiceCall() {
    if (!this.intro || this.countdown) return null;
    return this.intro.age + epsilon < C.practiceCueSeconds ? "high" : "low";
  }
  get stage() {
    if (this.time < C.warmupSeconds) return "warmup";
    if (this.passed < guidedCount) return this.passed % 2 ? "low" : "high";
    return "mixed";
  }
  get difficulty() {
    return this.mixedStart === null
      ? 0
      : clamp((this.time - this.mixedStart) / 140, 0, 1);
  }
  get effect() {
    return this.special?.started ? this.special.id : null;
  }
  get reversed() {
    return this.effect === "reverse";
  }
  get protected() {
    return this.flow > 0 || this.grace > 0 || this.effect === "giant";
  }
  get speed() {
    if (this.finale === "defence") return 130;
    if (this.finale === "rework") return 120;
    return (
      (C.baseSpeed + (C.maxSpeed - C.baseSpeed) * this.difficulty) *
      (this.slow ? 0.66 : 1)
    );
  }
  movePlayer(dt, level, practice = false) {
    const p = this.player;
    if (this.reversed) level = clamp(2 * HOVER - level, 0, 1);
    // Quicker response when changing direction after coffee, with less drift.
    const response = this.coffee ? 1.8 : 1;
    const neutral = this.mode !== "classic" && Math.abs(level - HOVER) < 0.12;
    // Let a roomful of voices hold one steady instruction for a middle gate.
    const target = this.party && !practice && neutral ? this.next : null;
    if (target && Math.abs(target.base - 250) < 60) {
      level = clamp(HOVER + (p.y - target.base) * 0.009, 0, 1);
    }
    p.vy = clamp(
      (p.vy + (C.gravity - level * C.riseStrength) * dt * response) *
        Math.exp(-(neutral ? 5 : 1.6) * dt * response),
      -C.maxVelocity,
      C.maxVelocity,
    );
    p.y += p.vy * dt;
    if (
      practice ||
      this.stage !== "mixed" ||
      this.time - this.mixedStart < 2 ||
      this.mode !== "classic" ||
      this.finale === "defence"
    ) {
      // In the two vocal modes a sustained correct note can earn a perfect pass.
      const vocal = !practice && this.mode !== "classic";
      const top = vocal ? C.guidedHigh : 90,
        bottom = vocal ? C.guidedLow : C.worldHeight - 95;
      if (p.y < top || p.y > bottom) p.vy = 0;
      p.y = clamp(p.y, top, bottom);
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
  gate(x, def, center, gap, w, guided = false, moving = false) {
    const o = {
      x,
      def,
      base: center,
      center,
      gap,
      w,
      guided,
      moving,
      phase: Math.random() * 6.28,
      passed: false,
      error: 0,
    };
    this.obstacles.push(o);
    return o;
  }
  spawn() {
    const index = this.gates++;
    const guided = index < guidedCount,
      vocal = this.mode !== "classic";
    const d = this.difficulty;
    let gap = guided
      ? C.guidedGap
      : C.initialGap - (C.initialGap - C.minimumGap) * d;
    let center = 250;
    const last = this.obstacles.at(-1)?.base ?? 250;
    let def = guided && vocal ? VOICE_GATES[index] : this.definition();
    if (guided) center = index % 2 === 0 ? C.guidedHigh : C.guidedLow;
    else if (vocal) {
      // Hold a loud or silent note through the gate. Avoid large, rapid jumps.
      const heights = [140, 365, 250];
      const choices = heights.filter(
        (h) => Math.abs(h - last) <= 160 || this.speed < 130,
      );
      center =
        index === guidedCount
          ? 250
          : choices[Math.floor(Math.random() * choices.length)];
      gap = center === 250 ? 230 : 206;
      def = { ...def, cue: mixedCue(def, heights.indexOf(center), index) };
    } else if (index > guidedCount) {
      const reach = 125 - 40 * d;
      center = clamp(
        last + (Math.random() * 2 - 1) * reach,
        gap / 2 + 35,
        C.worldHeight - gap / 2 - 50,
      );
    }
    const o = this.gate(
      this.player.x + this.nextGate - this.distance,
      def,
      center,
      gap,
      guided ? C.guidedWidth : def.id === "framework" ? 170 : 115,
      guided,
      !guided && !vocal && this.time > 42 && index % 3 === 2,
    );
    this.nextGate += guided
      ? o.w + 2 * this.player.r + C.approachSeconds * C.baseSpeed
      : vocal
        ? o.w + 2 * this.player.r + this.speed * 2.35
        : C.obstacleSpacing - d * 60;
    if (!guided) {
      const slot = (index - guidedCount) % 10;
      let reward = slot === 0 ? FOOTNOTE : slot === 2 ? BONUSES[0] : null;
      if (!reward && (slot === 5 || slot === 8 || Math.random() < 0.13))
        reward = BONUSES[Math.floor(Math.random() * BONUSES.length)];
      if (reward)
        this.bonuses.push({
          x: o.x + o.w / 2,
          y: center,
          gate: o,
          def: reward,
        });
    }
  }
  react(pose, text, seconds = 2.6) {
    this.reaction = { pose, text, until: this.time + seconds };
  }
  mood() {
    if (this.reaction && this.time > this.reaction.until) this.reaction = null;
    if (this.chapter !== this.lastChapter || this.time >= this.nextThought) {
      if (this.reaction) return;
      this.lastChapter = this.chapter;
      this.nextThought = this.time + 16;
      this.react(
        [null, 3, 1, 2, null, 3][this.chapter],
        CHAPTERS[this.chapter].thought,
      );
    }
  }
  updateSpecial() {
    if (this.finale) return;
    if (!this.special && this.time >= this.nextSpecial) {
      const card = drawCard(this.specialDeck, SPECIALS);
      this.special = { ...card, start: this.time + 2.4, started: false };
      this.emit("warning", card);
    }
    const s = this.special;
    if (!s || this.time < s.start) return;
    if (!s.started) {
      s.started = true;
      if (s.id === "reverse") this.grace = Math.max(this.grace, 1);
      if (s.id === "knit") this.react(2, "Avhandling i slätstickning.", 5);
      if (s.id === "giant") this.react(3, "Jag ÄR den teoretiska ramen!", 5);
      if (s.id === "reviewer") {
        // Retarget only a gate with reaction time left, even on narrow screens.
        const o = this.obstacles.find(
          (o) => o.x > this.player.x + this.speed * 1.7,
        );
        if (o) {
          o.moving = false;
          o.shift = { from: o.center, start: this.time };
          const delta = o.center < 250 ? 87 : -87;
          o.base = clamp(
            o.center + delta,
            o.gap / 2 + 35,
            C.worldHeight - o.gap / 2 - 50,
          );
          o.def = { ...VOICE_GATES[5], cue: "Ny lucka! Följ pilen." };
        }
        this.react(1, "Var det inte klart nyss?");
      }
      this.emit("special", s);
    }
    if (this.time >= s.start + 5) {
      if (s.id === "reverse" || s.id === "giant")
        this.grace = Math.max(this.grace, 1);
      this.special = null;
      this.nextSpecial = this.time + (this.party ? 1.4 : 3 + Math.random() * 2);
    }
  }
  addScore(points) {
    if (this.interlude || this.won) return;
    this.total += points;
    if (this.party || this.finale === "defence") return;
    this.progress(this.score + points);
  }
  progress(value) {
    this.score = Math.min(100, value);
    for (const [threshold, title] of MILESTONES)
      if (this.score >= threshold && !this.milestones.has(threshold)) {
        this.milestones.add(threshold);
        this.emit("milestone", { value: threshold, title });
      }
    if (this.score === 100)
      this.enter(this.finale === "rework" ? "defence" : "celebration");
  }
  enter(phase) {
    this.finale = phase;
    this.phaseAt = this.time;
    this.special = this.reaction = null;
    this.obstacles = [];
    this.bonuses = [];
    this.flow = this.slow = this.coffee = this.grace = this.streak = 0;
    this.impact = null;
    this.player.y = 250;
    this.player.vy = 0;
    if (phase === "mail") this.score = 93;
    if (phase === "rework") {
      this.nextGate = this.distance + this.speed * 2.6;
      this.grace = 1.6;
      this.gates = Math.max(this.gates, guidedCount);
    }
    if (phase === "defence") {
      DEFENCE.forEach((role, i) =>
        this.gate(
          this.player.x + this.speed * (2.5 + 3.9 * i),
          role,
          i === 1 ? C.guidedLow : C.guidedHigh,
          208,
          120,
          true,
        ),
      );
    }
    this.emit(phase === "mail" ? "revision" : phase);
  }
  timeline() {
    if (this.party && this.time >= PARTY_SECONDS - 1e-8) {
      this.time = PARTY_SECONDS;
      this.enter("won");
      return;
    }
    if (this.finale === "celebration" && this.time - this.phaseAt >= 2)
      this.enter("mail");
    else if (this.finale === "mail" && this.time - this.phaseAt >= 5)
      this.enter("rework");
    if (this.party) {
      if (!this.finale)
        this.progress(Math.floor((100 * this.time) / partyDraft));
      else if (this.finale === "rework")
        this.progress(
          93 +
            Math.floor(
              (7 * (this.time - partyDraft - 7)) /
                (partyDefence - partyDraft - 7),
            ),
        );
    }
  }
  pass(o) {
    o.passed = true;
    this.passed++;
    if (this.passed === guidedCount) this.mixedStart = this.time;
    if (this.finale === "defence") {
      this.defended++;
      if (!o.hit) this.emit("pass", o);
      if (this.defended === DEFENCE.length && !this.party) this.enter("won");
      return;
    }
    const perfect = !o.hit && o.error <= 22;
    const clearance = o.gap / 2 - this.player.r - o.error;
    const close = !o.hit && clearance >= 0 && clearance < 12;
    this.streak = perfect ? this.streak + 1 : 0;
    if (perfect) this.perfects++;
    let points = this.flow ? 4 : 2;
    if (close) {
      points++;
      this.emit("near");
    }
    if (this.streak === 3) {
      this.streak = 0;
      this.flow = 7;
      this.react(3, "”Äntligen!”");
      this.emit("flow");
    } else if (perfect) this.emit("perfect", this.streak);
    if (!o.hit) this.emit("pass", o);
    this.addScore(o.hit ? 0 : points);
  }
  collect(def) {
    if (def.effect === "save") this.footnote = true;
    if (def.effect === "flow") this.flow = 7;
    if (def.effect === "slow") this.slow = 7;
    if (def.effect === "coffee") {
      this.coffee = this.slow = 7;
      this.react(0, "Kaffe är också en metod.", 4);
    } else if (def.effect === "save")
      this.react(null, "Det här blir en fotnot.");
    else this.react(3, "Det lossnar!");
    this.emit("bonus", def);
    this.addScore(["points", "coffee"].includes(def.effect) ? 3 : 1);
  }
  hit(o) {
    if (this.protected || this.impact) return;
    if (o?.hit) return;
    if (!this.footnote && !this.party) return this.die(o?.def.id ?? "boundary");
    if (o) o.hit = true;
    this.streak = 0;
    this.player.vy = 0;
    const saved = this.footnote;
    this.footnote = false;
    if (this.party && o) {
      this.impact = {
        gate: o,
        age: 0,
        message: saved
          ? "Räddad av en fotnot!"
          : SETBACKS[this.misses++ % SETBACKS.length],
      };
      this.reaction = null;
      this.bonuses = this.bonuses.filter((b) => b.gate !== o);
      this.emit("setback");
      return;
    }
    this.grace = 1.6;
    this.player.y = o?.center ?? this.next?.center ?? 250;
    this.emit("save");
  }
  updateBreak(dt, level) {
    // Both rehearsal and collision recovery end with the same three beats.
    // Only the rehearsal responds to the room. Neither advances the course.
    const before = this.countdown;
    if (this.intro && !before) {
      this.movePlayer(dt, level);
      const call = this.practiceCall;
      if (
        call === "high"
          ? level >= 0.7 && this.player.y <= 190
          : level <= 0.15 && this.player.y >= 310
      )
        this.intro.matched = call;
    }
    const pause = this.intro ?? this.impact;
    pause.age += dt;
    const count = this.countdown;
    if (count === before) return;
    if (count) return this.emit("countdown", count);

    if (this.intro) {
      this.intro = null;
      this.player.y = 255;
      this.player.vy = 0;
    } else {
      const { gate } = this.impact;
      this.impact = null;
      this.obstacles = this.obstacles.filter((o) => o !== gate);
      this.player.y = clamp(gate.center, C.guidedHigh, C.guidedLow);
      this.grace = 1.6;
      this.pass(gate);
    }
    this.emit("continue");
  }
  update(dt, level) {
    if (!this.alive || this.won) return;
    if (this.intro || this.impact) return this.updateBreak(dt, level);
    this.time += dt;
    this.timeline();
    if (this.interlude || this.won) return;
    for (const k of ["flow", "slow", "coffee", "grace"])
      this[k] = Math.max(0, this[k] - dt);
    const p = this.player;
    this.mood();
    this.updateSpecial();
    this.movePlayer(dt, level);
    const dx = this.speed * dt;
    this.distance += dx;
    for (const item of [...this.obstacles, ...this.bonuses]) item.x -= dx;
    // Keep at least two approach lengths in memory for instructions and Reviewer 2.
    if (this.finale !== "defence")
      while (
        p.x + this.nextGate - this.distance <=
        Math.max(this.width + 80, p.x + this.speed * 6)
      )
        this.spawn();
    for (const o of this.obstacles) {
      if (!o.announced && o.x <= p.x + p.r + C.approachSeconds * C.baseSpeed) {
        o.announced = true;
        this.emit("obstacle", o.def);
        if (!this.special && o.def.id === "knit")
          this.react(2, "Bara ett varv till…");
        if (!this.special && o.def.id === "reviewer")
          this.react(1, "På allvar?");
      }
      if (o.shift) {
        const t = clamp((this.time - o.shift.start) / 0.82, 0, 1);
        o.center = o.shift.from + (o.base - o.shift.from) * t * t * (3 - 2 * t);
        if (t === 1) delete o.shift;
      } else
        o.center =
          o.base +
          (o.moving ? Math.sin(this.time * 1.1 + o.phase) * C.gateTravel : 0);
      if (o.passed) continue;
      if (o.x + o.w < p.x - p.r) {
        const before = this.finale;
        this.pass(o);
        if (this.finale !== before) return;
        continue;
      }
      if (o.x > p.x + p.r) continue;
      if (o.x <= p.x && o.x + o.w >= p.x)
        o.error = Math.max(o.error ?? 0, Math.abs(p.y - o.center));
      const bottom = o.center + o.gap / 2;
      if (
        circleRect(p.x, p.y, p.r, {
          x: o.x,
          y: 0,
          w: o.w,
          h: o.center - o.gap / 2,
        }) ||
        circleRect(p.x, p.y, p.r, {
          x: o.x,
          y: bottom,
          w: o.w,
          h: C.worldHeight - bottom,
        })
      ) {
        this.hit(o);
        if (!this.alive || this.impact) return;
      }
    }
    for (const b of this.bonuses) {
      if (b.gate) b.y = b.gate.center;
      if (!b.collected && Math.hypot(p.x - b.x, p.y - b.y) < p.r + 23) {
        b.collected = true;
        const before = this.finale;
        this.collect(b.def);
        if (this.finale !== before) return;
      }
    }
    this.obstacles = this.obstacles.filter((o) => o.x + o.w > -30);
    this.bonuses = this.bonuses.filter((b) => b.x > -100 && !b.collected);
    if (p.y - p.r < 0 || p.y + p.r > C.worldHeight - 15) {
      if (this.protected) {
        p.y = clamp(p.y, p.r + 1, C.worldHeight - 16 - p.r);
        p.vy = 0;
      } else this.hit();
    }
  }
  die(id) {
    this.alive = false;
    this.react(4, "", Infinity);
    this.emit("over", id);
  }
}
