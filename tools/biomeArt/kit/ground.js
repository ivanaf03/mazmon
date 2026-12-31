import { createCanvas } from '../../capsuleArt/pixelCanvas.js';
import { drawRows, eachPixel, hash, softNoise, toneAt } from '../brush.js';

export const BLOCK = 64;
const FINE_SHARE = 0.6;
const SPARK = 0.18;

export const PEBBLES = [
  ['.hh.', 'hmmd', '.dd.'],
  ['hm', 'dd'],
  ['hmm', 'mdd'],
];
export const TUFTS = [
  ['..h..', 'h.h.h', '.hmh.', '.ddd.'],
  ['h..h', '.hh.', '.dd.'],
  ['.h.', 'hmh', '.d.'],
];
export const CRACKS = [
  ['d...', '.dd.', '...d', '..d.'],
  ['..d..', '.d...', 'd.dd.', '....d'],
  ['dd...', '..d..', '..dd.'],
];

function wrapped(canvas) {
  return { set: (x, y, color) => canvas.set((x + BLOCK) % BLOCK, (y + BLOCK) % BLOCK, color) };
}

export function scatter(canvas, { count, shapes, colors, seed }) {
  for (let index = 0; index < count; index += 1) {
    const x = Math.floor(hash(index, 1, seed) * BLOCK);
    const y = Math.floor(hash(index, 2, seed) * BLOCK);
    const shape = shapes[Math.floor(hash(index, 3, seed) * shapes.length)];
    drawRows(wrapped(canvas), { x, y }, shape, colors);
  }
}

export function drawSoil({ ramp, seed, contrast = 0.62, speckle = 0.98, details = [] }) {
  const canvas = createCanvas(BLOCK, BLOCK);
  eachPixel({ width: BLOCK, height: BLOCK }, (x, y) => {
    const broad = softNoise(x, y, { cell: 16, period: BLOCK, seed });
    const fine = softNoise(x, y, { cell: 4, period: BLOCK, seed: seed + 1 });
    const level = 0.42 + (broad - 0.5) * contrast + (fine - 0.5) * contrast * FINE_SHARE;
    const spark = hash(x, y, seed + 2) > speckle ? SPARK : 0;
    canvas.set(x, y, toneAt(ramp, level + spark));
  });
  details.forEach((detail, index) => scatter(canvas, { seed: seed + 10 + index, ...detail }));
  return canvas;
}

export function drawDunes({ ramp, seed, waves = 4 }) {
  const canvas = createCanvas(BLOCK, BLOCK);
  const turn = Math.PI * 2;
  eachPixel({ width: BLOCK, height: BLOCK }, (x, y) => {
    const bend = softNoise(x, y, { cell: 32, period: BLOCK, seed }) * turn;
    const ripple = Math.sin((turn * waves * y) / BLOCK + bend + Math.sin((turn * x) / BLOCK));
    const grain = (hash(x, y, seed + 1) - 0.5) * 0.14;
    canvas.set(x, y, toneAt(ramp, 0.5 + ripple * 0.22 + grain));
  });
  return canvas;
}

function slabAt(x, y, { width, height, shift }) {
  const row = Math.floor(y / height);
  const moved = x + (row % 2) * shift;
  const column = Math.floor((moved % BLOCK) / width);
  return { row, column, dx: moved % width, dy: y % height };
}

export function drawSlabs({ ramp, joint, seed, width = 16, height = 16, shift = 0, wear = 0.3 }) {
  const canvas = createCanvas(BLOCK, BLOCK);
  eachPixel({ width: BLOCK, height: BLOCK }, (x, y) => {
    const { row, column, dx, dy } = slabAt(x, y, { width, height, shift });
    if (dx === width - 1 || dy === height - 1) return canvas.set(x, y, joint);
    const own = (hash(column, row, seed) - 0.5) * wear;
    const stain = (softNoise(x, y, { cell: 8, period: BLOCK, seed: seed + 1 }) - 0.5) * wear;
    const lit = dx === 0 || dy === 0 ? 0.2 : 0;
    const grain = (hash(x, y, seed + 2) - 0.5) * 0.08;
    return canvas.set(x, y, toneAt(ramp, 0.48 + own + stain + lit + grain));
  });
  return canvas;
}

function shardAt(x, y, { cell, seed }) {
  let best = { reach: Infinity };
  let second = Infinity;
  const left = Math.floor(x / cell);
  const top = Math.floor(y / cell);
  const cells = BLOCK / cell;
  for (let row = top - 1; row <= top + 1; row += 1) {
    for (let column = left - 1; column <= left + 1; column += 1) {
      const key = [(column + cells) % cells, (row + cells) % cells];
      const cx = (column + 0.15 + hash(...key, seed) * 0.7) * cell;
      const cy = (row + 0.15 + hash(...key, seed + 1) * 0.7) * cell;
      const reach = Math.hypot(x - cx, y - cy);
      if (reach < best.reach) {
        second = best.reach;
        best = { reach, id: hash(...key, seed + 2), dx: x - cx, dy: y - cy };
      } else second = Math.min(second, reach);
    }
  }
  return { ...best, gap: second - best.reach };
}

export function drawFlagstones({ ramp, joint, seed, cell = 16, wear = 0.32 }) {
  const canvas = createCanvas(BLOCK, BLOCK);
  eachPixel({ width: BLOCK, height: BLOCK }, (x, y) => {
    const { gap, id, dx, dy } = shardAt(x, y, { cell, seed });
    if (gap < 1.3) return canvas.set(x, y, joint);
    const lit = gap < 2.8 ? (dx + dy < 0 ? 0.22 : -0.16) : 0;
    const grain = (hash(x, y, seed + 3) - 0.5) * 0.1;
    return canvas.set(x, y, toneAt(ramp, 0.48 + (id - 0.5) * wear + lit + grain));
  });
  return canvas;
}
