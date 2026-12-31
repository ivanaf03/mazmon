import { ballLight, drawRows, eachPixel, hash, toneAt } from '../biomeArt/brush.js';
import { BANNERS, HALL, POTS, SHADOWS } from './hallPlan.js';
import { wallLight } from './light.js';
import { CLAY, GOLD, OUTLINE, RUG } from './palette.js';

const BANNER = { halfWidth: 12, height: 62, tail: 9 };
const SHADOW_RIM = 0x141019;
const EMBLEM = [
  '...ggg...',
  '..g...g..',
  '.ggggggg.',
  '..gfffg..',
  '..gfwfg..',
  '..gfwfg..',
  '..gfffg..',
  '.ggggggg.',
  '...ggg...',
];
const EMBLEM_COLORS = { g: GOLD[4], f: 0xff9a3c, w: 0xfff1b8 };

function bannerBottom(dx) {
  return BANNER.height - (BANNER.halfWidth - Math.abs(dx)) * (BANNER.tail / BANNER.halfWidth);
}

function paintBanner(canvas, { x, y }) {
  const { halfWidth, height } = BANNER;
  for (let dx = -halfWidth - 2; dx <= halfWidth + 2; dx += 1) {
    canvas.set(x + dx, y - 1, GOLD[4]);
    canvas.set(x + dx, y, GOLD[2]);
    canvas.set(x + dx, y + 1, OUTLINE);
  }
  eachPixel({ x: -halfWidth, y: 2, width: halfWidth * 2 + 1, height }, (dx, dy) => {
    const rest = bannerBottom(dx) - dy;
    if (rest < 0) return;
    const isEdge = Math.abs(dx) === halfWidth || rest < 1;
    const isTrim = Math.abs(dx) >= halfWidth - 2 || rest < 3.5;
    const fold = Math.sin(dx * 0.75 + 0.6) * 0.13;
    const light = wallLight(x + dx, y + dy) * 1.3 + 0.12 + fold;
    const color = isEdge ? OUTLINE : toneAt(isTrim ? GOLD : RUG, light);
    canvas.set(x + dx, y + dy, color);
  });
  drawRows(canvas, { x: x - 4, y: y + 20 }, EMBLEM, EMBLEM_COLORS);
}

function paintPot(canvas, { x, y, radius, neck }) {
  const height = radius * 1.7;
  eachPixel({ x: -radius, y: -radius, width: radius * 2 + 1, height: radius * 2 }, (dx, dy) => {
    const light = ballLight(dx, dy, radius);
    if (light === null || dy > height / 2 + 1) return;
    const band = dy === -2 || dy === -1 ? 0.18 : 0;
    canvas.set(x + dx, y + dy, light < 0.12 ? OUTLINE : toneAt(CLAY, light * 0.95 + band));
  });
  for (let dx = -neck; dx <= neck; dx += 1) {
    canvas.set(x + dx, y - radius - 1, toneAt(CLAY, 0.9 - (dx + neck) / (neck * 3)));
    canvas.set(x + dx, y - radius, OUTLINE);
    canvas.set(x + dx, y - radius - 2, OUTLINE);
  }
}

function paintShadow(canvas, { x, y, radiusX, radiusY }) {
  eachPixel({ x: -radiusX, y: -radiusY, width: radiusX * 2, height: radiusY * 2 }, (dx, dy) => {
    const distance = ((dx + 0.5) / radiusX) ** 2 + ((dy + 0.5) / radiusY) ** 2;
    if (distance <= 1) canvas.set(x + dx, y + dy, distance < 0.55 ? OUTLINE : SHADOW_RIM);
  });
}

export function paintDecor(canvas) {
  BANNERS.forEach((banner) => paintBanner(canvas, banner));
  SHADOWS.forEach((shadow) => paintShadow(canvas, shadow));
  paintPot(canvas, { x: POTS.x + 12, y: POTS.y - 10, radius: 9, neck: 4 });
  paintPot(canvas, { x: POTS.x - 3, y: POTS.y - 4, radius: 7, neck: 3 });
}

export function paintVignette(canvas) {
  const reach = 40;
  eachPixel(HALL, (x, y) => {
    const border = Math.min(x, y, HALL.width - 1 - x, HALL.height - 1 - y);
    if (border / reach < hash(x, y, 41) * 0.9) canvas.set(x, y, OUTLINE);
  });
}
