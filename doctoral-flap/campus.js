import { CONFIG as C } from "./config.js";

// Pixel bounds on the photographic sheets. Trim the transparent space between
// rows so every building sits on the same baseline.
const arken = [22, 21, 1214, 416];
const otaniemi = [12, 453, 1230, 390];
const helsinki = [6, 855, 1242, 394];
const linden = [0, 0, 418, 418];
const cathedral = [424, 0, 404, 418];
const birches = [836, 0, 418, 418];
const bike = [0, 480, 427, 320];
const lamp = [570, 423, 116, 415];
const bench = [835, 490, 419, 316];
const cumulus = [0, 864, 418, 361];
const gulls = [420, 882, 408, 331];
const cirrus = [835, 908, 419, 265];

// Each placement gives the clipping, its left edge, baseline, and printed width.
const skyline = [
  [cumulus, 26, 160, 186],
  [gulls, 272, 102, 80],
  [cirrus, 389, 200, 198],
  [cathedral, 641, 439, 389],
  [cirrus, 927, 126, 181],
  [gulls, 1253, 156, 95],
  [cumulus, 1358, 217, 228],
];
const facades = [
  [arken, 28, 444, 866],
  [otaniemi, 930, 444, 876],
  [helsinki, 1833, 444, 858],
];
const foreground = [
  [lamp, 65, 466, 44],
  [bench, 111, 474, 96],
  [bike, 301, 480, 104],
  [lamp, 644, 463, 40],
  [birches, 781, 471, 210],
  [bench, 888, 481, 89],
  [linden, 1002, 477, 198],
  [bike, 1162, 483, 87],
];

function strip(r, sheet, clippings, period, offset) {
  if (!sheet.naturalWidth) return;
  for (let x = -Math.floor(offset % period); x < r.width; x += period) {
    for (const [bounds, left, bottom, width] of clippings) {
      if (x + left >= r.width || x + left + width <= 0) continue;
      const height = Math.round((width * bounds[3]) / bounds[2]);
      r.ctx.drawImage(
        sheet,
        ...bounds,
        x + left,
        bottom - height,
        width,
        height,
      );
    }
  }
}

export function campusCollage(r, distance) {
  const { ctx, inks, width } = r;
  // Keep the glass entrance of Arken in frame on small screens at takeoff.
  const entranceX = Math.max(width / 2, width / 4 + 108);
  const origin = Math.max(0, 461 - entranceX);
  const skyX = origin + distance * 0.055;
  r.rect(0, 0, width, C.worldHeight, inks.paper);
  if (r.sky.naturalWidth) {
    for (let x = -Math.floor(skyX % 1600); x < width; x += 1600)
      ctx.drawImage(r.sky, x, 0, 1600, C.worldHeight);
  }
  strip(r, r.courtyard, skyline, 1600, skyX);
  strip(r, r.campus, facades, 2720, origin + distance * 0.25);
  strip(r, r.courtyard, foreground, 1350, origin + distance * 0.4);
  // A single wash keeps scenery pale without showing the skyline through walls.
  ctx.globalAlpha = 0.53;
  r.rect(0, 0, width, C.worldHeight, inks.paper);
  ctx.globalAlpha = 1;
}
