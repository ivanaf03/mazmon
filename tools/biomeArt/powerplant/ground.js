import { createCanvas, fillRect } from '../../capsuleArt/pixelCanvas.js';
import { eachPixel, hash, softNoise, toneAt } from '../brush.js';
import { PLANT } from './palette.js';

const SIZE = 64;
const PLATE = 32;
const { plate, steel, abyss, volt, amber, ink } = PLANT;
const TURN = Math.PI * 2;
export const PIT_FRAMES = 6;

function paintPlate(canvas, { x, y }, index) {
  eachPixel({ x, y, width: PLATE, height: PLATE }, (px, py) => {
    const grime = softNoise(px, py, { cell: 8, period: SIZE, seed: 201 }) - 0.5;
    const brushed = hash(Math.floor(px / 6), py, 202) - 0.5;
    const level = 0.5 + grime * 0.38 + brushed * 0.12 + (hash(index, 0, 203) - 0.5) * 0.1;
    canvas.set(px, py, toneAt(plate, level));
  });
  fillRect(canvas, { x, y, width: PLATE, height: 1 }, plate[4]);
  fillRect(canvas, { x, y, width: 1, height: PLATE }, plate[3]);
  fillRect(canvas, { x, y: y + PLATE - 1, width: PLATE, height: 1 }, steel[1]);
  fillRect(canvas, { x: x + PLATE - 1, y, width: 1, height: PLATE }, steel[1]);
  [
    [3, 3],
    [27, 3],
    [3, 27],
    [27, 27],
  ].forEach(([dx, dy]) => {
    fillRect(canvas, { x: x + dx, y: y + dy, width: 2, height: 2 }, steel[2]);
    canvas.set(x + dx, y + dy, steel[5]);
  });
}

export function drawGrate() {
  const canvas = createCanvas(32, 16);
  fillRect(canvas, { x: 1, y: 1, width: 30, height: 14 }, ink);
  fillRect(canvas, { x: 2, y: 2, width: 28, height: 12 }, steel[2]);
  for (let row = 0; row < 4; row += 1) {
    fillRect(canvas, { x: 4, y: 3 + row * 3, width: 24, height: 1 }, ink);
    fillRect(canvas, { x: 4, y: 4 + row * 3, width: 24, height: 1 }, steel[4]);
  }
  return canvas;
}

function paintTread(canvas, { x, y }) {
  for (let row = 0; row < 5; row += 1) {
    for (let column = 0; column < 5; column += 1) {
      const px = x + 7 + column * 4;
      const py = y + 7 + row * 4;
      const lean = (row + column) % 2;
      canvas.set(px, py + lean, plate[4]);
      canvas.set(px + 1, py + 1 - lean, plate[4]);
      canvas.set(px + 1, py + 2 - lean, plate[0]);
    }
  }
}

export function drawPlates() {
  const canvas = createCanvas(SIZE, SIZE);
  [0, 1, 2, 3].forEach((index) =>
    paintPlate(canvas, { x: (index % 2) * PLATE, y: Math.floor(index / 2) * PLATE }, index),
  );
  paintTread(canvas, { x: 0, y: PLATE });
  return canvas;
}

export function drawWalkway() {
  const canvas = createCanvas(SIZE, SIZE);
  eachPixel({ width: SIZE, height: SIZE }, (x, y) => {
    const level = 0.55 + (softNoise(x, y, { cell: 8, period: SIZE, seed: 211 }) - 0.5) * 0.4;
    const isSlit = x % 8 > 1 && y % 8 === 4;
    const isEdge = y % 16 === 0 || x % 16 === 0;
    const color = isSlit ? steel[1] : isEdge ? steel[2] : toneAt(plate.slice(1), level);
    canvas.set(x, y, color);
  });
  return canvas;
}

function sparkTone(x, y, frame) {
  const cell = 16;
  const column = Math.floor(x / cell);
  const row = Math.floor(y / cell);
  const birth = Math.floor(hash(column, row, 221) * PIT_FRAMES);
  if ((frame + birth) % PIT_FRAMES > 1) return null;
  const dx = Math.abs((x % cell) - 3 - Math.floor(hash(column, row, 222) * 10));
  const dy = Math.abs((y % cell) - 3 - Math.floor(hash(column, row, 223) * 10));
  if (dx + dy === 0) return volt[3];
  return dx + dy === 1 ? volt[1] : null;
}

export function drawPit(frame) {
  const canvas = createCanvas(SIZE, SIZE);
  const turn = (TURN * frame) / PIT_FRAMES;
  eachPixel({ width: SIZE, height: SIZE }, (x, y) => {
    const drift = softNoise(x, y, { cell: 16, period: SIZE, seed: 224 });
    const haze = Math.sin(TURN * (drift * 1.6 + y / SIZE) + turn);
    const base = haze > 0.86 ? volt[0] : toneAt(abyss, 0.5 + haze * 0.5);
    canvas.set(x, y, sparkTone(x, y, frame) ?? base);
  });
  return canvas;
}

export const STRIPES = { colors: [amber[3], ink], width: 4 };

export function paintStripes(canvas, area) {
  eachPixel(area, (x, y) => {
    const band = Math.floor((x + y) / STRIPES.width) % STRIPES.colors.length;
    canvas.set(x, y, STRIPES.colors[band]);
  });
}
