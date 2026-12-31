import { drawRows, eachPixel, hash, softNoise, toneAt } from '../biomeArt/brush.js';
import { createCanvas, fillRect } from '../capsuleArt/pixelCanvas.js';
import { GOLD, IRON, OUTLINE, PAPER, WOOD } from './palette.js';

const BOARD = { size: 64, frame: 6, plank: 16 };
const CORNER = [
  'kkkkkkkkkkkk',
  'kGGgggggggk.',
  'kGrRggggbbk.',
  'kgRbggbbkkk.',
  'kgggbbk.....',
  'kgggbk......',
  'kggbk.......',
  'kggbk.......',
  'kgbk........',
  'kgbk........',
  'kkkk........',
];
const CORNER_COLORS = { k: OUTLINE, G: GOLD[5], g: GOLD[3], b: GOLD[2], r: GOLD[5], R: GOLD[1] };
const LINK = ['.kkkk.', 'kIiihk', 'kik.hk', 'kik.hk', 'kik.hk', 'kihhhk', '.kkkk.'];
const LINK_COLORS = { k: OUTLINE, I: IRON[5], i: IRON[4], h: IRON[2] };

const BUTTON = { width: 24, height: 17 };
const BUTTON_LOOKS = {
  normal: { base: 0.24, spread: 0.1, light: 0.62, border: WOOD[0], rim: null },
  hover: { base: 0.36, spread: 0.12, light: 0.85, border: WOOD[0], rim: GOLD[2] },
  focus: { base: 0.42, spread: 0.14, light: 0.95, border: OUTLINE, rim: GOLD[4] },
  pressed: { base: 0.16, spread: 0.08, light: 0.2, border: OUTLINE, rim: GOLD[4] },
  disabled: { base: 0.08, spread: 0.05, light: 0.16, border: WOOD[0], rim: null },
};

function grain(x, y, seed) {
  const streak = softNoise(x, y * 8, { cell: 16, period: 64, seed });
  const fiber = softNoise(x, y * 8, { cell: 8, period: 64, seed: seed + 1 });
  return streak * 0.6 + fiber * 0.4 - 0.5;
}

function plankLight(x, y) {
  const row = Math.floor(y / BOARD.plank);
  const inside = y % BOARD.plank;
  if (inside === 0) return 0;
  const edge = inside === 1 ? 0.14 : inside === BOARD.plank - 1 ? -0.08 : 0;
  return 0.27 + (hash(row % 2, 0, 51) - 0.5) * 0.08 + edge + grain(x, y, 52 + (row % 2)) * 0.26;
}

function frameTone(distance) {
  if (distance === 0 || distance === BOARD.frame - 1) return OUTLINE;
  return WOOD[distance === 1 ? 6 : distance === 2 ? 5 : distance === 3 ? 4 : 3];
}

export function drawBoard() {
  const { size, frame } = BOARD;
  const canvas = createCanvas(size, size);
  eachPixel({ width: size, height: size }, (x, y) => {
    const distance = Math.min(x, y, size - 1 - x, size - 1 - y);
    const inner = distance === frame ? 0.55 : 1;
    canvas.set(
      x,
      y,
      distance < frame ? frameTone(distance) : toneAt(WOOD, plankLight(x, y) * inner),
    );
  });
  const flip = (rows) => rows.map((row) => [...row].reverse().join(''));
  const right = size - CORNER[0].length;
  const bottom = size - CORNER.length;
  drawRows(canvas, { x: 0, y: 0 }, CORNER, CORNER_COLORS);
  drawRows(canvas, { x: right, y: 0 }, flip(CORNER), CORNER_COLORS);
  drawRows(canvas, { x: 0, y: bottom }, CORNER.toReversed(), CORNER_COLORS);
  drawRows(canvas, { x: right, y: bottom }, flip(CORNER.toReversed()), CORNER_COLORS);
  return canvas;
}

function drawButton({ base, spread, light, border, rim }) {
  const { width, height } = BUTTON;
  const canvas = createCanvas(width, height);
  eachPixel({ width, height }, (x, y) => {
    const fromSide = Math.min(x, width - 1 - x);
    const fromEnd = Math.min(y, height - 1 - y);
    if (fromSide === 0 && fromEnd === 0) return;
    const distance = Math.min(fromSide, fromEnd);
    if (distance === 0) canvas.set(x, y, border);
    else if (distance === 1 && rim) canvas.set(x, y, rim);
    else if (y === (rim ? 2 : 1)) canvas.set(x, y, toneAt(WOOD, light));
    else canvas.set(x, y, toneAt(WOOD, base + grain(x, y, 61) * spread * 2));
  });
  return canvas;
}

export function drawButtons() {
  return Object.fromEntries(
    Object.entries(BUTTON_LOOKS).map(([name, look]) => [name, drawButton(look)]),
  );
}

export function drawPaper() {
  const size = 40;
  const canvas = createCanvas(size, size);
  eachPixel({ width: size, height: size }, (x, y) => {
    const distance = Math.min(x, y, size - 1 - x, size - 1 - y);
    const torn = hash(x, y, 71) > 0.72 ? 1 : 0;
    if (distance < torn) return;
    const corner = Math.min(x, size - 1 - x) + Math.min(y, size - 1 - y);
    if (corner < 3) return;
    if (distance === torn) canvas.set(x, y, PAPER[0]);
    else if (distance <= 2) canvas.set(x, y, PAPER[2]);
    else
      canvas.set(
        x,
        y,
        softNoise(x, y, { cell: 5, period: 40, seed: 73 }) > 0.8 ? PAPER[3] : PAPER[4],
      );
  });
  return canvas;
}

export function drawChain() {
  const canvas = createCanvas(6, 12);
  drawRows(canvas, { x: 0, y: 0 }, LINK, LINK_COLORS);
  fillRect(canvas, { x: 2, y: 6, width: 2, height: 6 }, IRON[4]);
  fillRect(canvas, { x: 1, y: 7, width: 1, height: 5 }, OUTLINE);
  fillRect(canvas, { x: 4, y: 7, width: 1, height: 5 }, OUTLINE);
  return canvas;
}
