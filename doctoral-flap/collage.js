import { cutout } from "./prints.js";
import { CHAPTERS } from "./story.js";
import { clamp } from "./config.js";

const clippings = [
  [],
  ["books", "pages", "index"],
  ["bust", "eye", "stair"],
  ["cup", "wool", "chair"],
  ["typewriter", "pages", "pen"],
  ["professor", "committee", "reader"],
];
const marginalia = ["", "jfr s. 42", "Cogito?", "Paus", "STRYK!", "§"];
// Screen-printed marginalia sit behind the playable layer and never use bonus markers.
export function chapterPrint(r, distance) {
  const { ctx: c, game: g, inks: p, width: w } = r;
  const section = g.chapter;
  if (!section) return;
  c.save();
  c.globalAlpha = section === 2 ? 0.35 : 0.22;
  r.rect(0, 0, w, 495, CHAPTERS[section].ink);
  const xStart = -((distance * 0.16) % 1080);
  for (let left = xStart; left < w; left += 1080) {
    clippings[section].forEach((name, i) => {
      const x = left + 130 + i * 355,
        y = [121, 376, 97][i];
      if (x < -100 || x > w + 100) return;
      const reward = name === "cup" || name === "chair";
      c.save();
      c.translate(x, y);
      c.rotate(i === 1 ? 0.18 : -0.19);
      c.globalAlpha = 0.44;
      r.circle(0, 0, 66, p.cream);
      cutout(c, reward ? r.rewards : r.objects, name, 0, 0, 132, 0, reward);
      r.caption(
        marginalia[section],
        33,
        53,
        138,
        "30px Anton",
        30,
        section === 4 ? p.red : p.blue,
      );
      c.restore();
    });
  }
  if (section === 4) {
    c.globalAlpha = 0.65;
    for (let i = 0; i < 11; i++) {
      const x = w + 50 - ((distance * 0.86 + i * 197) % (w + 100));
      const y = 45 + ((i * 113) % 384) + Math.sin(r.elapsed * 2 + i) * 35;
      r.paper(x, y, 34, 41, Math.sin(i + r.elapsed) * 0.6);
      r.line(x - 6, y + 14, x + 49, y - 3, p.red, 4);
      r.line(x + 25, y - 18, x + 7, y + 36, p.red, 3);
    }
  }
  if (section === 5) {
    c.globalAlpha = 0.7;
    for (let x = 0; x < w + 90; x += 90) {
      c.fillStyle = x % 180 ? p.red : p.blue;
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x + 86, 0);
      c.lineTo(x + 43, 52);
      c.fill();
      r.circle(x + 43, 18, 8, p.yellow);
    }
  }
  c.restore();
}

function knit(r, t) {
  const { ctx: c, inks: p, width: w } = r;
  const amount = clamp(Math.min(t / 2, (5 - t) / 0.8), 0, 1);
  c.save();
  for (let side = 0; side < 2; side++) {
    c.save();
    if (side) {
      c.translate(0, 495);
      c.scale(1, -1);
    }
    const depth = amount * 65;
    r.rect(0, 0, w, depth, p.red);
    for (let row = 0; row < 5; row++) {
      const y = depth - 16 * row;
      const color = [p.cream, p.blue, p.yellow, p.ink, p.pink][row];
      for (let x = 0; x < w + 12; x += 20) {
        r.line(x - 8, y - 11, x, y, color, 5);
        r.line(x, y, x + 8, y - 11, color, 5);
      }
    }
    c.restore();
  }
  c.restore();
}

function redPencil(r, t) {
  const { ctx: c, inks: p, width: w } = r;
  const drop = r.reduced ? 1 : clamp(t / 1.35, 0, 1);
  const x = w * 0.72 - Math.max(0, t - 1.35) * 30;
  const y = drop * drop * 315 + (t > 4 && !r.reduced ? (t - 4) * 480 : 0);
  c.save();
  c.translate(x, y);
  c.rotate(0.27);
  r.rect(-25, -344, 50, 279, p.red, p.ink);
  r.rect(-20, -344, 9, 279, p.pink);
  r.rect(8, -344, 17, 279, r.dots);
  r.rect(-25, -324, 50, 18, p.yellow, p.ink);
  c.beginPath();
  c.moveTo(-25, -65);
  c.lineTo(25, -65);
  c.lineTo(0, 0);
  c.closePath();
  c.fillStyle = p.paper;
  c.fill();
  c.strokeStyle = p.ink;
  c.stroke();
  c.beginPath();
  c.moveTo(-8, -21);
  c.lineTo(8, -21);
  c.lineTo(0, 0);
  c.fillStyle = p.red;
  c.fill();
  c.rotate(-Math.PI / 2);
  r.caption("REVIDERING", 192, 0, 194, "25px Anton", 22, p.cream);
  c.restore();
  if (drop === 1 && t < 4) r.line(x, 315, w * 0.79, 308, p.red, 8);
}

export function specialPrint(r) {
  const { game: g } = r;
  if (!g.effect) return;
  const t = g.time - g.special.start;
  if (g.effect === "knit") knit(r, t);
  if (g.effect === "pencil") redPencil(r, t);
}

export function celebration(r) {
  const { ctx: c, inks: p, width: w } = r;
  c.save();
  for (let side = 0; side < 2; side++) {
    c.save();
    c.translate(side ? w : 0, 235);
    if (side) c.scale(-1, 1);
    const branch = Math.min(155, w * 0.17);
    for (let i = 0; i < 14; i++) {
      const a = (i / 13) * Math.PI;
      const x = branch * (1.16 - 0.91 * Math.sin(a)),
        y = 200 * Math.cos(a);
      c.save();
      c.translate(x, y);
      c.rotate(a - 0.75);
      c.fillStyle = i % 2 ? p.green : p.yellow;
      c.beginPath();
      c.ellipse(0, 0, 35, 12, 0, 0, Math.PI * 2);
      c.fill();
      r.line(-30, 0, 20, 0, p.ink, 1.8);
      c.restore();
    }
    c.restore();
  }
  for (let i = 0; i < 76; i++) {
    const x = (i * 173.7 + w * 0.15 + Math.sin(i + r.elapsed) * 24) % w;
    const y = ((i * 67 + r.elapsed * (85 + (i % 7) * 13)) % 570) - 30;
    c.save();
    c.translate(x, y);
    c.rotate(i + r.elapsed * 2);
    if (i % 6 === 0) r.paper(0, 0, 18, 21);
    else
      r.rect(-4, -9, 9, 20, [p.red, p.blue, p.green, p.yellow, p.cream][i % 5]);
    c.restore();
  }
  c.restore();
}

export function thought(r) {
  const { game: g, ctx: c, inks: p } = r;
  const text = g.reaction?.text;
  if (!text || g.effect === "giant") return;
  const width = Math.min(r.width * 0.88, 207),
    height = text.length > 33 ? 70 : 52;
  const x = clamp(g.player.x - 28, width / 2 + 6, r.width - width / 2 - 6);
  const dir = g.player.y < 180 ? 1 : -1;
  const y = g.player.y + dir * (76 + height / 2);
  c.save();
  c.translate(x, y);
  c.rotate(-0.045);
  r.circle(13, -dir * (height / 2 + 6), 6, p.cream, p.ink);
  r.circle(24, -dir * (height / 2 + 18), 3, p.ink);
  r.rect(-width / 2 + 3, -height / 2 + 4, width, height, p.blue);
  r.rect(-width / 2, -height / 2, width, height, p.cream, p.ink);
  r.caption(text, 0, 0, width - 14, '800 15px "DM Sans"', 17);
  c.restore();
}
