import { CONFIG as C } from "./config.js";
import { printObstacle, printBonus } from "./prints.js";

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
    this.campus = artwork("campus.svg");
    this.courtyard = artwork("courtyard.svg");
    this.sprite = artwork("researcher.webp");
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
    this.canvas.width = box.width * dpr;
    this.canvas.height = box.height * dpr;
    this.scale = box.height / C.worldHeight;
    this.dpr = dpr;
    this.width = box.width / this.scale;
    this.game.resize(this.width);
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
  panorama(image, distance, height, opacity, offset = 0) {
    if (!image.naturalWidth) return;
    const width = Math.round(
      (image.naturalWidth * height) / image.naturalHeight,
    );
    this.ctx.globalAlpha = opacity;
    for (
      let x = -Math.floor((distance + offset) % width);
      x < this.width;
      x += width
    )
      this.ctx.drawImage(image, x, C.worldHeight - height, width, height);
  }
  background(distance) {
    const c = this.ctx,
      w = this.width;
    this.rect(0, 0, w, C.worldHeight, P.paper);
    // Keep Arken in view at take-off, even on a narrow phone.
    const offset = Math.max(0, 477 - w / 2);
    this.panorama(this.sky, distance * 0.055, C.worldHeight, 0.85, offset);
    this.panorama(this.campus, distance * 0.25, C.worldHeight, 1, offset);
    this.panorama(this.courtyard, distance * 0.4, 220, 0.9, offset);
    // A single wash keeps scenery pale without showing the skyline through walls.
    c.globalAlpha = 0.55;
    this.rect(0, 0, w, C.worldHeight, P.paper);
    c.globalAlpha = 1;
    this.rect(0, 495, w, 15, P.ink);
    for (let x = -(distance * 0.5) % 28; x < w + 10; x += 28)
      this.line(x, 512, x + 13, 497, P.yellow, 10);
    this.rect(0, 495, w, 3, P.ink);
  }
  researcher(x, y, level, scale = 1) {
    const c = this.ctx;
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    c.rotate((level - 0.42) * -0.32);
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
    if (this.sprite.naturalWidth) c.drawImage(this.sprite, -61, -50, 120, 100);
    else this.circle(0, 0, 18, P.red, P.ink);
    if (level > 0.8) this.caption("!!", 49, -40, 24, "23px Anton", 24, P.red);
    c.restore();
  }
  draw(state, level, dt) {
    if (state === "START" || !this.scale) return;
    if (!this.reduced && !["PAUSED", "GAME_OVER"].includes(state))
      this.elapsed += dt;
    const c = this.ctx;
    c.setTransform(this.dpr * this.scale, 0, 0, this.dpr * this.scale, 0, 0);
    const g = this.game;
    const active = ["PLAYING", "PAUSED", "GAME_OVER"].includes(state);
    this.background(this.reduced ? 0 : active ? g.distance : this.elapsed * 12);
    if (active) {
      g.obstacles.forEach((o) => printObstacle(this, o));
      g.bonuses.forEach((b) => printBonus(this, b));
      if (g.flow) {
        this.circle(g.player.x, g.player.y, 58, "#ffca2560", P.green);
        this.caption(
          "FLYT · " + Math.ceil(g.flow) + " s",
          g.player.x,
          g.player.y < 80 ? g.player.y + 68 : g.player.y - 68,
          100,
        );
      }
      if (g.slow)
        this.caption(
          "ANDRUM · " + Math.ceil(g.slow) + " s",
          this.width / 2,
          40,
          130,
        );
      this.researcher(g.player.x, g.player.y, level);
    } else if (state === "READY") {
      const mobile = this.narrow.matches;
      const x = this.width * (mobile ? 0.53 : 0.76);
      const y = mobile ? 54 + (g.player.y - 90) * 0.22 : g.player.y;
      this.researcher(x, y, level, mobile ? 0.85 : 1.55);
    }
  }
}
