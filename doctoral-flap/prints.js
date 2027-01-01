import { CONFIG as C } from "./config.js";

// Each name locates one cutout on a four-column sheet. The posters are composed
// at play size so the type and the edges of the flight path stay sharp.
export const objects = [
  "talk",
  "pen",
  "stamp",
  "wool",
  "professor",
  "books",
  "clock",
  "phone",
  "pages",
  "monitor",
  "bust",
  "typewriter",
  "reader",
  "scales",
  "microscope",
  "committee",
  "board",
  "index",
  "glass",
  "brain",
  "eye",
  "stair",
  "binders",
  "frame",
];
export const rewards = [
  "cup",
  "handshake",
  "letter",
  "plane",
  "mugs",
  "chair",
  "ink",
  "thumb",
];

export function cutout(
  ctx,
  sheet,
  name,
  x,
  y,
  width,
  angle = 0,
  reward = false,
) {
  const index = (reward ? rewards : objects).indexOf(name);
  if (!sheet.naturalWidth || index < 0) return;
  const cell = sheet.naturalWidth / 4;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.drawImage(
    sheet,
    (index % 4) * cell,
    Math.floor(index / 4) * cell,
    cell,
    cell,
    -width / 2,
    -width / 2,
    width,
    width,
  );
  ctx.restore();
}

function polygon(c, color, ...points) {
  c.beginPath();
  c.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.closePath();
  c.fillStyle = color;
  c.fill();
}

function proofMark(c, x, y, color, cross) {
  c.save();
  c.translate(x, y);
  c.strokeStyle = color;
  c.lineCap = "round";
  c.lineWidth = 2.3;
  c.beginPath();
  if (cross) {
    c.moveTo(-8, -9);
    c.lineTo(9, 8);
    c.lineTo(4, 4);
    c.moveTo(7, -10);
    c.lineTo(-8, 10);
  } else {
    c.moveTo(11, -5);
    c.bezierCurveTo(-3, -10, -20, 2, -11, 6);
    c.bezierCurveTo(3, 10, 26, -8, 5, -8);
    c.lineTo(-8, -6);
  }
  c.stroke();
  c.restore();
}

// One key plate, two spot colours. A different arrangement for each family.
function poster(r, o, y, height, upper, hasImage, near, far) {
  const { ctx: c, inks: p } = r;
  const { w, x, def } = o;
  const index = objects.indexOf(def.print);
  const design = (index + def.tier) % 4;
  const [paper, spot] = [
    [p.red, p.yellow],
    [p.blue, p.pink],
    [p.yellow, p.red],
    [p.green, p.yellow],
  ][design];
  const edge = upper ? y + height : y;
  // Leave a narrow paper edge where a poster meets a detailed facade.
  r.rect(x - 2, y, w + 4, height, p.cream);
  c.save();
  c.translate(x, y);
  c.beginPath();
  c.rect(0, 0, w, height);
  c.clip();
  r.rect(0, 0, w, height, paper);
  // Large diagonal bands continue to the edge of the screen on tall gates.
  r.rect(0, 0, w * 0.32, height, r.dots);
  for (let k = -w; k < height + w; k += w * 1.5) {
    polygon(c, spot, 0, k + w * 0.62, w, k, w, k + w * 0.24, 0, k + w * 0.86);
    polygon(
      c,
      p.ink,
      0,
      k + w * 0.92,
      w,
      k + w * 0.3,
      w,
      k + w * 0.35,
      0,
      k + w * 0.97,
    );
  }
  const cy = height / 2;
  const size = Math.min(height, w * 1.04);
  if (hasImage) {
    const space = Math.max(1, height - near - far);
    const center = cy + ((upper ? -1 : 1) * (near - far)) / 2;
    const diameter = Math.min(w * 1.06, space);
    const radius = diameter * 0.49;
    c.translate(w * 0.5, center);
    r.circle(-6, -5, radius, p.cream);
    r.circle(4, 0, radius, spot);
    if (design === 0 || design === 2) {
      r.rect(-w * 0.5, -diameter * 0.42, w * 0.5, diameter * 0.8, r.dots);
      polygon(
        c,
        paper,
        -w * 0.5,
        radius * 0.92,
        -w * 0.5,
        -radius * 0.8,
        w * 0.48,
        radius,
      );
    } else {
      polygon(c, p.cream, -radius, radius, 0, -radius * 1.1, radius, radius);
      r.rect(0, -radius, w / 2, radius * 2, r.dots);
    }
    const tilt = (index % 2 ? 1 : -1) * 0.075;
    cutout(c, r.objects, def.print, 0, 1, diameter, tilt);
    // A redacted gaze, a blue-pencil X or a hand-drawn circle.
    if (def.print === "bust" || def.id === "reviewer") {
      c.rotate(-0.08);
      r.rect(
        -diameter * 0.12,
        -diameter * 0.12,
        diameter * 0.57,
        diameter * 0.093,
        p.red,
      );
    } else if (diameter > 66) {
      proofMark(
        c,
        w * 0.33,
        -diameter * 0.34,
        design === 0 ? p.cream : p.red,
        index % 2 === 1,
      );
    }
  } else if (size > 28) {
    r.circle(w * 0.19, cy, size * 0.46, spot);
    r.rect(0, 0, w * 0.55, height, r.dots);
    // Offset quarter-circles and parallel rules on the opposing strip.
    c.fillStyle = p.ink;
    c.beginPath();
    c.arc(w, upper ? height : 0, size * 0.53, 0, Math.PI * 2);
    c.fill();
    for (let i = 0; i < 3; i++) {
      const dx = i * 7;
      r.line(w - 13 - dx, cy - 12, w - 29 - dx, cy + 12, p.cream, 2.4);
    }
  }
  c.restore();
  r.rect(x, edge - (upper ? 4 : 0), w, 4, p.ink);
  r.rect(x + w * 0.68, edge - (upper ? 4 : 0), w * 0.26, 4, p.red);
}

function headline(r, o, edge, above, scale) {
  const { ctx: c, inks: p } = r;
  const x = o.x + o.w / 2;
  const dir = above ? -1 : 1;
  const width = Math.min(o.w + 24, 174);
  const titleY = edge + dir * 32 * scale;
  c.save();
  c.translate(x, titleY);
  c.scale(1, scale);
  c.rotate(above ? -0.031 : 0.031);
  const h = 48;
  const left = -width / 2;
  // Cut paper, with one off-register red edge instead of a box outline.
  r.rect(left + 3, -h / 2 + 3, width, h, p.red);
  polygon(
    c,
    p.ink,
    left - 2,
    -h / 2,
    width / 2,
    -h / 2 - 1,
    width / 2 - 1,
    h / 2,
    left + 1,
    h / 2 + 1,
  );
  r.caption(
    o.def.title.toUpperCase(),
    0,
    1,
    width - 10,
    "17px Anton",
    18,
    p.cream,
  );
  c.restore();
}
function note(r, o, above, scale) {
  const { ctx: c, inks: p } = r;
  const x = o.x + o.w / 2;
  const msgHeight = 41;
  c.save();
  c.translate(x, above ? 25 * scale : C.worldHeight - 25 * scale);
  c.scale(1, scale);
  c.rotate(above ? 0.045 : -0.045);
  const half = Math.min(75, o.w / 2 + 7);
  const bottom = msgHeight / 2;
  polygon(
    c,
    p.yellow,
    -half,
    -bottom,
    half - 1,
    -bottom - 1,
    half - 3,
    -14,
    half,
    -10,
    half - 2,
    2,
    half,
    6,
    half - 3,
    bottom,
    -half,
    bottom,
    -half + 2,
    11,
    -half,
    5,
    -half + 2,
    -6,
  );
  r.caption(
    o.def.message,
    0,
    0,
    half * 2 - 10,
    '800 11px "DM Sans"',
    12,
    p.ink,
  );
  polygon(
    c,
    p.red,
    -half * 0.73,
    18,
    half * 0.37,
    16,
    half * 0.8,
    18,
    -half * 0.6,
    20,
  );
  c.restore();
}

export function printObstacle(r, o) {
  const { ctx: c, inks: p } = r;
  const { worldHeight } = C;
  const top = o.center - o.gap / 2,
    bottom = o.center + o.gap / 2;
  // Choose the side from the original centre. A moving gap must never flip its title.
  const above = o.base > worldHeight / 2;
  const difference = Math.abs(o.base * 2 - worldHeight);
  const travel = o.moving ? C.gateTravel : 0;
  const shortSide = (worldHeight - o.gap - difference) / 2 - travel;
  const longSide = shortSide + difference;
  // Leave room for the cutout throughout the motion. Reserve 62 units for
  // the headline and 51 for the note, tightening the spacing on shallow gates.
  const imageAbove = difference > 58 ? above : !above;
  const stripAbove = shortSide < 42 ? above : !imageAbove;
  const room = longSide - (imageAbove === above ? 54 : 0);
  const scale = Math.max(
    0.76,
    Math.min(1, stripAbove === above ? room / 113 : shortSide / 55),
  );
  const titleSpace = 62 * scale,
    noteSpace = 51 * scale;
  poster(
    r,
    o,
    0,
    top,
    true,
    imageAbove,
    above ? titleSpace : 5,
    stripAbove ? noteSpace : 2,
  );
  poster(
    r,
    o,
    bottom,
    worldHeight - bottom,
    false,
    !imageAbove,
    above ? 5 : titleSpace,
    stripAbove ? 2 : noteSpace,
  );
  headline(r, o, above ? top : bottom, above, scale);
  note(r, o, stripAbove, scale);
  if (!o.guided || o.passed) return;
  const x = o.x + o.w / 2,
    y = above ? top + 30 : bottom - 30;
  c.save();
  c.translate(x, y);
  if (above) c.rotate(Math.PI);
  r.circle(2, 2, 18, p.red);
  r.circle(0, 0, 18, p.yellow);
  polygon(
    c,
    p.ink,
    -12,
    0,
    0,
    -13,
    12,
    0,
    8,
    4,
    3,
    -2,
    3,
    11,
    -3,
    11,
    -3,
    -2,
    -8,
    4,
  );
  c.restore();
}

export function printBonus(r, b) {
  const { ctx: c, inks: p } = r;
  const x = b.x,
    y = b.y + Math.sin(r.elapsed * 2) * 3;
  c.save();
  c.translate(x, y);
  r.circle(-1, 0, 29, p.cream);
  r.circle(-3, 1, 24, p.green);
  r.circle(1, -2, 24, p.yellow);
  r.circle(5, 1, 21, r.dots);
  const wide = ["plane", "handshake", "mugs"].includes(b.def.print);
  if (b.def.effect === "save") {
    r.paper(-18, -19, 34, 39, -0.1);
    r.circle(-8, -8, 14, p.red);
    r.caption("1", -8, -8, 20, "21px Anton", 22, p.cream);
  } else cutout(c, r.rewards, b.def.print, 0, 0, wide ? 65 : 52, -0.13, true);
  // One shared sign, visible even for recognisably bureaucratic objects.
  r.rect(10, -34, 24, 24, p.cream);
  r.rect(12, -32, 20, 20, p.green);
  r.rect(20, -29, 4, 14, p.cream);
  r.rect(15, -24, 14, 4, p.cream);
  c.font = '800 12px "DM Sans"';
  const w = Math.min(156, c.measureText(b.def.title).width + 14);
  c.translate(0, 43);
  c.rotate(-0.036);
  r.rect(-w / 2 - 2, -12, w + 4, 24, p.cream);
  r.rect(-w / 2, -10, w, 20, p.green);
  r.caption(b.def.title, 0, 0, w - 8, '800 12px "DM Sans"', 13, p.cream);
  c.restore();
}
