import { CAPSULE_ART as ART } from '../../src/game/ui/theme.js';
import {
  LANTERN_FRAMES,
  LANTERN_SIZE,
  LIGHT_SIZE,
} from '../../src/game/capsule/machineGeometry.js';
import { createCanvas, fillEllipse, fillRect, outline, paste } from './pixelCanvas.js';

const PAPER_ROWS = [
  { y: 3, left: 3, right: 8 },
  { y: 4, left: 2, right: 9 },
  ...[5, 6, 7, 8, 9, 10].map((y) => ({ y, left: 1, right: 10 })),
  { y: 11, left: 2, right: 9 },
  { y: 12, left: 3, right: 8 },
];
const RIBS = [4, 7];
const CORE = { x: 5, y: 7, width: 2, height: 3 };
const LIGHT_BANDS = [
  { radius: 6, alpha: 200 },
  { radius: 11, alpha: 120 },
  { radius: 16, alpha: 60 },
  { radius: 22, alpha: 22 },
];
const DITHER_WIDTH = 1;

function paperTone(tones, x, row) {
  if (RIBS.includes(x)) return tones.dark;
  if (x <= row.left) return tones.light;
  if (x >= row.right) return tones.dark;
  return tones.mid;
}

function drawPaper(canvas, tones) {
  PAPER_ROWS.forEach((row) => {
    for (let x = row.left; x <= row.right; x += 1) canvas.set(x, row.y, paperTone(tones, x, row));
  });
}

function drawCaps(canvas, { lifted }) {
  const frame = ART.lanternFrame;
  const topY = lifted ? 0 : 1;
  const topX = lifted ? 0 : 3;
  fillRect(canvas, { x: 5, y: 0, width: 2, height: 1 }, frame.light);
  fillRect(canvas, { x: topX, y: topY, width: 6, height: 1 }, frame.light);
  if (!lifted) fillRect(canvas, { x: 2, y: 2, width: 8, height: 1 }, frame.mid);
  fillRect(canvas, { x: 2, y: 13, width: 8, height: 1 }, frame.light);
  fillRect(canvas, { x: 3, y: 14, width: 6, height: 1 }, frame.mid);
  fillRect(canvas, { x: 5, y: 15, width: 2, height: 1 }, ART.paper.lit.dark);
}

function drawFrame(state) {
  const canvas = createCanvas(LANTERN_SIZE.width, LANTERN_SIZE.height);
  const tones = ART.paper[state === 'open' ? 'lit' : state];
  drawPaper(canvas, tones);
  drawCaps(canvas, { lifted: state === 'open' });
  if (state === 'lit' || state === 'open') fillRect(canvas, CORE, ART.paper.lit.light);
  if (state === 'open') fillRect(canvas, { x: 4, y: 2, width: 4, height: 2 }, ART.light);
  return outline(canvas, ART.outline);
}

export function drawLanternSheet() {
  const states = Object.keys(LANTERN_FRAMES);
  const sheet = createCanvas(LANTERN_SIZE.width * states.length, LANTERN_SIZE.height);
  states.forEach((state) =>
    paste(sheet, drawFrame(state), { x: LANTERN_FRAMES[state] * LANTERN_SIZE.width }),
  );
  return sheet;
}

function bandAlpha(distance, x, y) {
  const band = LIGHT_BANDS.find(({ radius }) => distance <= radius);
  if (!band) return 0;
  const next = LIGHT_BANDS[LIGHT_BANDS.indexOf(band) + 1];
  const nearEdge = band.radius - distance < DITHER_WIDTH;
  if (nearEdge && next && (x + y) % 2 === 0) return next.alpha;
  return band.alpha;
}

export function drawLight() {
  const canvas = createCanvas(LIGHT_SIZE, LIGHT_SIZE);
  const center = LIGHT_SIZE / 2;
  fillEllipse(canvas, { x: center, y: center, radiusX: center - 1 }, (x, y) => {
    const alpha = bandAlpha(Math.hypot(x - center, y - center), x, y);
    if (alpha > 0) canvas.set(x, y, ART.light, alpha);
  });
  return canvas;
}
