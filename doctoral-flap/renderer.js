import { CONFIG as C } from "./config.js";
import { printObstacle, printBonus } from "./prints.js";
import { campusCollage } from "./campus.js";
import { chapterPrint, specialPrint, celebration, thought } from "./collage.js";

const P = {
  ink: "#171c47",
  paper: "#fff3d8",
  cream: "#fff8e4",
  blue: "#064fb5",
  red: "#df0740",
  yellow: "#ffc321",
  green: "#007764",
  pink: "#ffa4a0",
};
// Scale only the printed figure. The flight path and collision radius stay fixed.
const flightScale = 1.2;
function artwork(file) {
  const img = new Image();
  img.src = new URL(`./art/${file}`, import.meta.url).href;
  return img;
}

function halftone(ctx) {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 8;
  const c = tile.getContext("2d");
  c.fillStyle = "#171c4799";
  for (const n of [2, 6]) {
    c.beginPath();
    c.arc(n, n, 1.35, 0, Math.PI * 2);
    c.fill();
  }
  return ctx.createPattern(tile, "repeat");
}

export class Renderer {
  constructor(canvas, game) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.game = game;
    this.sky = artwork("sky.svg");
    this.campus = artwork("campus.webp");
    this.courtyard = artwork("courtyard.webp");
    this.sprite = artwork("researcher.webp");
    this.reactions = artwork("reactions.webp");
    this.inks = P;
    this.objects = artwork("obstacles.webp");
    this.rewards = artwork("bonuses.webp");
    this.dots = halftone(this.ctx);
    this.elapsed = 0;
    this.reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.narrow = matchMedia("(max-width: 700px)");
    this.resize();
  }
  resize() {
    const box = this.canvas.getBoundingClientRect(),
      dpr = Math.min(devicePixelRatio || 1, 2);
    if (!box.height || !box.width) return;
    const w = Math.round(box.width * dpr),
      h = Math.round(box.height * dpr);
    if (
      this.scale &&
      this.canvas.width === w &&
      this.canvas.height === h &&
      this.dpr === dpr
    )
      return false;
    this.canvas.width = w;
    this.canvas.height = h;
    this.scale = box.height / C.worldHeight;
    this.dpr = dpr;
    this.width = box.width / this.scale;
    this.game.resize(this.width);
    return true;
  }
  rect(x, y, w, h, fill, stroke) {
    const c = this.ctx;
    c.fillStyle = fill;
    c.fillRect(x, y, w, h);
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = 2;
      c.strokeRect(x, y, w, h);
    }
  }
  line(x, y, x2, y2, color = P.ink, width = 2) {
    const c = this.ctx;
    c.beginPath();
    c.strokeStyle = color;
    c.lineWidth = width;
    c.moveTo(x, y);
    c.lineTo(x2, y2);
    c.stroke();
  }
  circle(x, y, r, color, stroke) {
    const c = this.ctx;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = 2.5;
      c.stroke();
    }
  }
  caption(
    text,
    x,
    y,
    width,
    font = '800 13px "DM Sans"',
    lineHeight = 16,
    color = P.ink,
  ) {
    const c = this.ctx;
    c.font = font;
    c.fillStyle = color;
    c.textAlign = "center";
    c.textBaseline = "middle";
    const lines = [];
    let line = "";
    for (const word of text.split(" ")) {
      if (line && c.measureText(line + " " + word).width > width) {
        lines.push(line);
        line = "";
      }
      line += (line ? " " : "") + word;
    }
    lines.push(line);
    lines.forEach((s, i) =>
      c.fillText(s, x, y + (i - (lines.length - 1) / 2) * lineHeight, width),
    );
  }
  paper(x, y, w, h, angle = 0) {
    const c = this.ctx;
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(w / 70, h / 78);
    this.rect(4, 4, 70, 78, P.ink);
    this.rect(0, 0, 70, 78, P.cream, P.ink);
    this.rect(8, 10, 35, 6, P.red);
    for (let i = 0; i < 5; i++) {
      const yy = 26 + i * 10;
      this.line(8, yy, i === 4 ? 42 : 62, yy);
    }
    this.rect(46, 57, 24, 21, this.dots);
    c.restore();
  }
  background(distance, active = false) {
    const w = this.width;
    this.ctx.save();
    if (active && this.game.effect === "turn") {
      this.ctx.translate(0, 495);
      this.ctx.scale(1, -1);
    }
    campusCollage(this, distance);
    if (active) chapterPrint(this, distance);
    this.ctx.restore();
    if (active) specialPrint(this);
    this.rect(0, 495, w, 15, P.ink);
    for (let x = -(distance * 0.5) % 28; x < w + 10; x += 28)
      this.line(x, 512, x + 13, 497, P.yellow, 10);
    this.rect(0, 495, w, 3, P.ink);
  }
  researcher(x, y, level, scale = 1, pose = null) {
    const c = this.ctx;
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    c.rotate(-0.08 + (level - 0.42) * -0.32);
    this.line(-66 - level * 54, 25, -25, 19, P.pink, 7);
    this.line(-54 - level * 48, 37, -17, 27, P.green, 5);
    this.line(-65 - level * 32, 7, -39, 5, P.blue, 3);
    if (level > 0.55) {
      for (let i = 0; i < (level > 0.8 ? 3 : 1); i++) {
        const t = this.elapsed * 4 + i * 2;
        this.paper(
          -58 - i * 24,
          -28 + Math.sin(t) * 18,
          16,
          20,
          Math.cos(t) * 0.5,
        );
      }
    }
    if (this.sprite.naturalWidth) {
      // Offset the yellow ink behind the face so it stands out over windows.
      this.circle(-3, -21, 35, P.cream);
      this.circle(-3, -21, 33, P.yellow);
      this.circle(1, -22, 32, this.dots);
      if (pose !== null && this.reactions.naturalWidth) {
        const row = pose >= 3;
        c.drawImage(
          this.reactions,
          (pose % 3) * 561 + 1,
          row ? 465 : 0,
          559,
          row ? 470 : 462,
          -65,
          -55,
          130,
          109,
        );
        if (pose === 3) {
          this.caption("“", -45, -40, 32, "44px Anton", 35, P.blue);
          this.caption("”", 38, -45, 32, "39px Anton", 35, P.red);
        }
      } else c.drawImage(this.sprite, -61, -50, 120, 100);
    } else this.circle(0, 0, 18, P.red, P.ink);
    if (level > 0.8 && pose === null) {
      this.rect(30, -49, 39, 19, P.cream);
      this.caption("[sic!]", 49, -39, 36, "15px Anton", 17, P.red);
    }
    c.restore();
  }
  effectLabel(text, x, y) {
    this.ctx.font = '800 13px "DM Sans"';
    const width = this.ctx.measureText(text).width + 14;
    this.rect(x - width / 2, y - 10, width, 20, P.cream);
    this.caption(text, x, y, width);
  }
  impact() {
    const { game: g, ctx: c } = this;
    const { gate, age } = g.impact;
    const t = Math.min(1, age / C.impactSeconds);
    const x = g.player.x;
    const y = g.player.y;
    // A red correction stamp, a burst of loose pages and a bounce back to the gap.
    const bounce = this.reduced
      ? 0
      : Math.sin(Math.PI * t) * Math.exp(-1.6 * t);
    const lift = this.reduced ? Number(t === 1) : t * t * (3 - 2 * t);
    const direction = y > gate.center ? -1 : 1;
    const py = y + (gate.center - y) * lift + direction * bounce * 85;
    const px = x - Math.min(95, x * 0.48) * bounce;
    if (!g.countdown) {
      c.save();
      c.globalAlpha = Math.min(1, (1 - t) * 4);
      if (!this.reduced) {
        for (let i = 0; i < 14; i++) {
          const angle = i * 2.4 - 1.4;
          const speed = 100 + (i % 5) * 55;
          this.paper(
            x + 30 + Math.cos(angle) * speed * age,
            y + (Math.sin(angle) * speed - 152) * age + 200 * age * age,
            20 + (i % 3) * 6,
            31 + (i % 3) * 6,
            angle + age * (i % 2 ? 4 : -3),
          );
        }
      }
      const stampX = Math.min(this.width - 83, x + 105);
      c.translate(stampX, y);
      c.rotate(-0.16);
      const scale = this.reduced ? 1 : 1 + Math.max(0, 1 - t * 6) * 0.8;
      c.scale(scale, scale);
      this.rect(-80, -30, 160, 60, P.cream, P.red);
      this.rect(-76, -26, 152, 52, P.cream, P.red);
      this.caption("RETUR!", 0, 0, 142, "45px Anton", 45, P.red);
      c.restore();
    }
    c.save();
    c.translate(px, py);
    c.rotate(direction * bounce * 0.73);
    this.researcher(
      0,
      0,
      0.42,
      flightScale * (1 + bounce * 0.38),
      t < 0.53 ? 4 : 1,
    );
    c.restore();
  }
  draw(state, level, dt) {
    if (state === "START" || !this.scale) return;
    if (
      !this.reduced &&
      !this.game.impact &&
      !this.game.countdown &&
      !["PAUSED", "GAME_OVER"].includes(state)
    )
      this.elapsed += dt;
    const c = this.ctx;
    c.setTransform(this.dpr * this.scale, 0, 0, this.dpr * this.scale, 0, 0);
    const g = this.game;
    const active = ["PLAYING", "PAUSED", "GAME_OVER", "WON"].includes(state);
    this.background(
      this.reduced ? 0 : active ? g.distance : this.elapsed * 12,
      active,
    );
    if (active) {
      if (g.intro) {
        const portrait = this.width < 600;
        const x = this.width * (portrait ? 0.52 : 0.25);
        const y = portrait ? 125 + g.player.y * 0.71 : g.player.y;
        this.researcher(
          x,
          y,
          g.countdown ? 0.42 : level,
          portrait ? 1.15 : 1.8,
        );
        return;
      }
      if (g.won || g.finale === "celebration") {
        celebration(this);
        return;
      }
      if (g.finale === "mail") return;
      g.obstacles.forEach((o) => {
        if (o === g.impact?.gate) {
          const t = Math.min(1, g.impact.age / C.impactSeconds);
          c.save();
          c.globalAlpha = 1 - t * t;
          if (!this.reduced)
            c.translate(95 * t * t + Math.sin(39 * t) * 12 * (1 - t), 0);
          printObstacle(this, o);
          c.restore();
        } else printObstacle(this, o);
      });
      g.bonuses.forEach((b) => printBonus(this, b));
      if (g.impact) {
        this.impact();
        return;
      }
      if (g.protected)
        this.circle(
          g.player.x,
          g.player.y,
          58 * flightScale,
          "#ffca2560",
          P.green,
        );
      if (g.slow) {
        const side = g.player.y < 180 ? -1 : 1;
        const y = g.player.y + side * 84;
        this.effectLabel(
          (g.coffee ? "KAFFEKICK" : "ANDRUM") +
            " · " +
            Math.ceil(g.slow) +
            " s",
          g.player.x,
          Math.max(14, Math.min(481, y)),
        );
      }
      this.researcher(
        g.player.x,
        g.player.y,
        g.reversed ? 1 - level : level,
        flightScale * (g.effect === "giant" ? 1.85 : 1),
        g.reaction?.pose,
      );
      thought(this);
    } else if (state === "READY") {
      const mobile = this.narrow.matches && !(g.party && this.width > 700);
      const x = this.width * (mobile ? 0.53 : 0.76);
      const y = mobile ? 54 + (g.player.y - 90) * 0.22 : g.player.y;
      this.researcher(x, y, level, mobile ? 0.85 : 1.55);
    }
  }
}
