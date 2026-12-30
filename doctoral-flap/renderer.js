import { CONFIG as C } from "./config.js";
const P = {
  ink: "#304d57",
  paper: "#fffaf0",
  coral: "#c76d50",
  green: "#789582",
  light: "#dce5d9",
  line: "#b3c3b7",
  muted: "#7f968a",
};
export class Renderer {
  constructor(canvas, game) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.game = game;
    this.elapsed = 0;
    this.reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.narrow = matchMedia("(max-width: 660px)");
    this.resize();
  }
  resize() {
    const box = this.canvas.getBoundingClientRect(),
      dpr = Math.min(devicePixelRatio || 1, 2);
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
      c.lineWidth = 1;
      c.strokeRect(x, y, w, h);
    }
  }
  line(x, y, x2, y2, color = P.ink, width = 1) {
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
      c.lineWidth = 1.5;
      c.stroke();
    }
  }
  text(
    text,
    x,
    y,
    size = 12,
    color = P.ink,
    font = "monospace",
    align = "left",
  ) {
    const c = this.ctx;
    c.fillStyle = color;
    c.font = `${size}px ${font}`;
    c.textAlign = align;
    c.fillText(text, x, y);
  }
  wrap(text, x, y, maxWidth, size = 13, lineHeight = 17) {
    const c = this.ctx;
    c.font = `${size}px Arial`;
    let line = "";
    for (const word of text.split(" ")) {
      if (c.measureText(line + word).width > maxWidth && line) {
        this.text(line.trim(), x, y, size, P.ink, "Arial", "center");
        line = word + " ";
        y += lineHeight;
      } else line += word + " ";
    }
    this.text(line.trim(), x, y, size, P.ink, "Arial", "center");
    return y;
  }
  paper(x, y, w, h, angle = 0) {
    const c = this.ctx;
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    this.rect(3, 4, w, h, "#304d5710");
    this.rect(0, 0, w, h, P.paper, P.line);
    this.rect(9, 12, w * 0.55, 3, P.muted);
    for (let i = 0; i < 3; i++)
      this.rect(9, 23 + i * 8, w - 18 - (i === 2 ? 12 : 0), 1.5, "#b4c2b8");
    c.restore();
  }
  books(x, y, w, h) {
    let yy = y + h;
    let i = 0;
    const colors = ["#819689", "#d5b699", "#b5c4b4", "#e6ddc5"];
    while (yy > y) {
      const bh = Math.min(18 + (i % 3) * 6, yy - y);
      yy -= bh;
      this.rect(
        x + (i % 2) * 5,
        yy,
        w - (i % 2) * 8,
        bh - 2,
        colors[i % 4],
        P.muted,
      );
      this.line(x + 12, yy + 4, x + 12, yy + bh - 5, P.paper);
      this.line(x + 22, yy + bh / 2, x + w - 13, yy + bh / 2, "#ffffff50");
      i++;
    }
  }
  plant(x, y, scale = 1) {
    const c = this.ctx;
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    this.line(0, 0, -3, -100, P.muted, 2);
    for (let i = 0; i < 5; i++) {
      const side = i % 2 ? 1 : -1;
      c.save();
      c.translate(-1, -25 - i * 15);
      c.rotate(side * 0.65);
      c.fillStyle = "#9eb19b";
      c.beginPath();
      c.ellipse(side * 12, -12, 9, 23, side * 0.2, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
    this.rect(-19, -7, 38, 39, "#c7ad91");
    this.line(-19, -7, 19, -7, "#a98f79", 3);
    c.restore();
  }
  background(distance) {
    const c = this.ctx,
      w = this.width;
    this.rect(0, 0, w, C.worldHeight, "#e7ede2");
    // Quiet university corridor, in three parallax layers.
    const offset = (distance * 0.13) % 350;
    for (let x = -offset - 180; x < w + 350; x += 350) {
      this.rect(x, 40, 220, 303, "#e1e9dc", "#ccd7c9");
      this.line(x + 110, 40, x + 110, 342, "#ced9cc");
      this.line(x, 182, x + 220, 182, "#d0dbce");
      this.rect(x + 25, 75, 67, 74, "#dbe5d5");
      this.rect(x + 129, 203, 61, 118, "#dce5d6");
      this.text(
        "INSTITUTIONEN",
        x + 110,
        31,
        7,
        "#9cae9e",
        "monospace",
        "center",
      );
    }
    const near = (distance * 0.28) % 740;
    for (let x = -near - 80; x < w + 740; x += 740) {
      this.rect(x, 315, 205, 136, "#c9d5c5", "#adbeae");
      for (let row = 0; row < 3; row++) {
        this.rect(x + 7, 325 + row * 40, 191, 30, "#dde5d6");
        for (let j = 0; j < 12; j++) {
          const bw = 8 + (j % 3) * 3;
          this.rect(
            x + 13 + j * 15,
            329 + row * 40 + (j % 2) * 4,
            bw,
            26 - (j % 2) * 4,
            ["#a7b59f", "#b8c1a8", "#c6bba2", "#8ea799"][j % 4],
          );
        }
        this.line(x, 358 + row * 40, x + 205, 358 + row * 40, "#9aaf9d", 3);
      }
      this.plant(x + 294, 417, 0.8);
      this.paper(x + 414, 102, 80, 105, -0.045);
      this.text("SEMINARIUM", x + 454, 127, 8, P.muted, "monospace", "center");
      this.line(x + 429, 157, x + 464, 178, "#c4a38b");
      this.line(x + 464, 178, x + 478, 145, "#c4a38b");
      this.rect(x + 529, 165, 44, 45, "#e5d9aa");
      this.text("LÄS!", x + 551, 189, 9, P.muted, "monospace", "center");
    }
    this.rect(0, 450, w, 60, "#dce3d4");
    this.line(0, 450, w, 450, "#acbea9");
    this.line(0, 478, w, 478, "#d1dbca");
    for (let x = -(distance * 0.4) % 150; x < w; x += 150)
      this.line(x, 478, x - 30, 510, "#cbd7c4");
    this.rect(0, 495, w, 15, "#b6c8b2");
  }
  researcher(x, y, level, scale = 1) {
    const c = this.ctx;
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    c.rotate((level - 0.42) * -0.16);
    if (level > 0.55) {
      for (let i = 0; i < 3; i++) {
        const t = this.reduced ? i : this.elapsed * 3 + i;
        this.paper(
          -44 - i * 17,
          -26 + Math.sin(t) * 14,
          18,
          25,
          Math.sin(t) * 0.3,
        );
      }
    }
    this.line(-16, 26, -28, 43, P.ink, 8);
    this.line(4, 26, 17, 39, P.ink, 8);
    this.line(-28, 44, -14, 45, P.ink, 6);
    this.line(17, 40, 30, 40, P.ink, 6);
    this.rect(-28, -3, 17, 32, "#a38d76", P.ink);
    c.fillStyle = P.coral;
    c.beginPath();
    c.roundRect(-20, -10, 42, 42, 12);
    c.fill();
    this.line(7, 2, 35, 15, "#b75e44", 9);
    this.line(33, 14, 42, 8, "#e5b997", 7);
    this.circle(-2, -27, 21, "#e7bb98", P.ink);
    c.fillStyle = P.ink;
    c.beginPath();
    c.arc(-6, -35, 20, Math.PI, Math.PI * 2.05);
    c.fill();
    for (let i = 0; i < 4; i++)
      this.line(
        -20 + i * 9,
        -44,
        -22 + i * 9,
        -52 - level * (i % 2 ? 16 : 7),
        P.ink,
        3,
      );
    this.circle(-5, -28, 7, "#ffffff30", P.ink);
    this.circle(11, -28, 7, "#ffffff30", P.ink);
    this.line(2, -28, 4, -28, P.ink, 2);
    this.circle(-4, -27, 1.8, P.ink);
    this.circle(12, -27, 1.8, P.ink);
    if (level > 0.8) this.circle(7, -13, 4, P.ink);
    else this.line(3, -14, 11, -14 + (level < 0.2 ? 2 : -1), P.ink, 1.5);
    this.rect(13, 7, 37, 24, "#54717a", P.ink);
    this.line(10, 32, 53, 32, P.ink, 3);
    this.circle(33, 19, 3, "#c9d5cf");
    this.rect(-38, 4, 13, 16, P.paper, P.ink);
    c.strokeStyle = P.ink;
    c.lineWidth = 2;
    c.beginPath();
    c.arc(-40, 12, 5, Math.PI / 2, Math.PI * 1.5);
    c.stroke();
    this.line(-34, 0, -31, -6 - level * 8, "#91a89a");
    if (level > 0.85) {
      this.circle(-30, -6, 2, P.coral);
      this.circle(-41, -14, 2, P.coral);
    }
    c.restore();
  }
  obstacle(o) {
    const c = this.ctx,
      top = o.center - o.gap / 2,
      bottom = o.center + o.gap / 2;
    const color =
      o.def.type === "abstract"
        ? "#9da99f"
        : o.def.type === "yarn"
          ? "#cca48c"
          : "#c1cdbb";
    for (const [y, h] of [
      [-8, top + 8],
      [bottom, C.worldHeight - bottom],
    ]) {
      this.rect(o.x + 5, y + 3, o.w, h, "#304d5712");
      this.rect(o.x, y, o.w, h, color, P.muted);
      c.save();
      c.beginPath();
      c.rect(o.x, y, o.w, h);
      c.clip();
      if (o.def.type === "books") this.books(o.x + 3, y + 3, o.w - 6, h - 6);
      else if (o.def.type === "yarn") {
        c.save();
        c.beginPath();
        c.rect(o.x, y, o.w, h);
        c.clip();
        c.strokeStyle = "#926b58";
        c.lineWidth = 2;
        for (let j = 0; j < 9; j++) {
          c.beginPath();
          for (let k = 0; k <= h; k += 4) {
            const xx =
              o.x +
              o.w / 2 +
              Math.sin(k * 0.045 + j * 0.5 + this.elapsed * 0.3) *
                (o.w / 2 - 10 - j * 2);
            k ? c.lineTo(xx, y + k) : c.moveTo(xx, y + k);
          }
          c.stroke();
        }
        this.line(o.x + 12, y + 20, o.x + o.w - 10, y + h - 10, P.paper, 3);
        c.restore();
      } else if (o.def.type === "coffee") {
        for (let yy = y + 18; yy < y + h - 30; yy += 57) {
          this.circle(o.x + 30, yy + 8, 13, "#d6ae8c", P.muted);
          this.circle(o.x + 76, yy + 10, 13, "#c7a581", P.muted);
          this.rect(o.x + 14, yy + 22, 34, 26, "#8ca18e");
          this.rect(o.x + 62, yy + 24, 34, 24, "#ab8c79");
          this.rect(o.x + 49, yy + 26, 12, 14, P.paper);
        }
      } else {
        for (let yy = y + 15; yy < y + h - 50; yy += 90)
          this.paper(o.x + 13, yy, o.w - 27, 70, ((yy % 3) - 1) * 0.02);
        if (o.def.type === "abstract") {
          c.strokeStyle = P.ink;
          c.lineWidth = 2;
          c.strokeRect(o.x + 14, y + 14, o.w - 28, Math.max(20, h - 28));
        }
      }
      c.restore();
    }
    // Labels stay inside the collision bodies; the flying gap stays uncluttered.
    const labelY = top > 83 ? top - 67 : bottom + 12;
    this.rect(o.x - 17, labelY, o.w + 34, 55, P.paper, P.muted);
    this.wrap(o.def.title, o.x + o.w / 2, labelY + 22, o.w + 22, 12, 16);
    if (top > 128) {
      this.text(
        "ÄRENDE " + String(o.def.id.length * 17).padStart(3, "0"),
        o.x + o.w / 2,
        labelY - 12,
        8,
        P.ink,
        "monospace",
        "center",
      );
    }
    const messageY = bottom + (top > 83 ? 16 : 80);
    if (messageY + 64 < C.worldHeight - 15) {
      this.rect(o.x + 8, messageY, o.w - 16, 64, "#efead6");
      this.wrap(o.def.message, o.x + o.w / 2, messageY + 19, o.w - 25, 9, 13);
    }
    this.line(o.x, top, o.x + o.w, top, P.ink, 3);
    this.line(o.x, bottom, o.x + o.w, bottom, P.ink, 3);
    if (o.guided && !o.passed) {
      const up = o.center === C.guidedHigh;
      const x = o.x + o.w / 2;
      const y = up ? bottom - 30 : top + 30;
      this.circle(x, y, 18, P.ink);
      const sign = up ? -1 : 1;
      this.line(x, y - sign * 9, x, y + sign * 9, P.paper, 2.5);
      for (const dx of [-8, 8])
        this.line(x + dx, y, x, y + sign * 9, P.paper, 2.5);
    }
  }
  bonus(b) {
    const y = b.y + (this.reduced ? 0 : Math.sin(this.elapsed * 2) * 4);
    this.circle(b.x, y, 25, "#fbf6d7", "#b6a56e");
    if (b.def.icon === "cup") {
      this.rect(b.x - 8, y - 8, 15, 18, P.paper, P.ink);
      this.circle(b.x + 10, y, 5, P.paper, P.ink);
      this.line(b.x - 10, y + 12, b.x + 12, y + 12, P.ink, 2);
    } else
      this.text(
        b.def.icon === "star" ? "✦" : "✓",
        b.x,
        y + 7,
        25,
        P.green,
        "Georgia",
        "center",
      );
    this.text(b.def.title, b.x, y + 42, 10, P.ink, "Arial", "center");
  }
  draw(state, level, dt) {
    this.elapsed += dt;
    const c = this.ctx;
    c.setTransform(this.dpr * this.scale, 0, 0, this.dpr * this.scale, 0, 0);
    const g = this.game;
    const active = ["PLAYING", "PAUSED", "GAME_OVER"].includes(state);
    const distance = active ? g.distance : this.reduced ? 0 : this.elapsed * 12;
    this.background(distance);
    if (active) {
      g.obstacles.forEach((o) => this.obstacle(o));
      g.bonuses.forEach((b) => this.bonus(b));
      if (g.flow) {
        this.circle(g.player.x, g.player.y, 53, "#fdf6c360", "#b7ac72");
        this.text(
          "FLYT · " + Math.ceil(g.flow) + " s",
          g.player.x,
          g.player.y - 64,
          10,
          P.ink,
          "monospace",
          "center",
        );
      }
      if (g.slow)
        this.text(
          "ANDRUM · " + Math.ceil(g.slow) + " s",
          this.width / 2,
          40,
          11,
          P.ink,
          "monospace",
          "center",
        );
      this.researcher(g.player.x, g.player.y, level);
    } else {
      const mobile = this.narrow.matches,
        x = mobile
          ? this.width * 0.56
          : this.width * (this.width < 850 ? 0.84 : 0.76),
        y =
          state === "READY"
            ? mobile
              ? 65 + (g.player.y - 60) * 0.23
              : g.player.y
            : mobile
              ? 73
              : 242 + (this.reduced ? 0 : Math.sin(this.elapsed * 1.5) * 10);
      this.researcher(
        x,
        y,
        state === "READY" ? level : 0.55,
        mobile ? 0.95 : 1.55,
      );
      if (!mobile) {
        this.paper(x + 80, y - 125, 43, 55, 0.17);
        this.text(
          "(arbete pågår)",
          x,
          y + 103,
          12,
          P.muted,
          "monospace",
          "center",
        );
        this.text(
          "FIG. 1 — DOKTORAND I FÄLT",
          x,
          424,
          9,
          P.muted,
          "monospace",
          "center",
        );
        this.line(x - 78, 437, x + 78, 437, P.line);
      }
    }
  }
}
