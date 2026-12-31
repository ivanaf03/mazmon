import { createCanvas } from '../../capsuleArt/pixelCanvas.js';
import { drawRows, eachPixel, hash, softNoise, toneAt } from '../brush.js';
import { FOREST } from './palette.js';

const SIZE = 64;
const TUFTS = 22;
const PEBBLES = 13;
const TUFT_SHAPES = [
  ['..l..', 'l.l.l', '.lml.', '.ddd.'],
  ['l..l', '.ll.', '.dd.'],
  ['.l.', 'lml', '.d.'],
];
const PEBBLE_SHAPES = [
  ['.hh.', 'hmmd', '.dd.'],
  ['hm', 'dd'],
  ['hmm', 'mdd'],
];

function wrappedCanvas(canvas) {
  return { set: (x, y, color) => canvas.set((x + SIZE) % SIZE, (y + SIZE) % SIZE, color) };
}

function scatter(canvas, { count, shapes, colors, seed }) {
  for (let index = 0; index < count; index += 1) {
    const x = Math.floor(hash(index, 1, seed) * SIZE);
    const y = Math.floor(hash(index, 2, seed) * SIZE);
    const shape = shapes[Math.floor(hash(index, 3, seed) * shapes.length)];
    drawRows(wrappedCanvas(canvas), { x, y }, shape, colors);
  }
}

function paintPatches(canvas, { ramp, seed, contrast, speckle }) {
  eachPixel({ width: SIZE, height: SIZE }, (x, y) => {
    const broad = softNoise(x, y, { cell: 16, period: SIZE, seed });
    const fine = softNoise(x, y, { cell: 4, period: SIZE, seed: seed + 1 });
    const level = 0.42 + (broad - 0.5) * contrast + (fine - 0.5) * contrast * 0.6;
    const spark = hash(x, y, seed + 2) > speckle ? 0.18 : 0;
    canvas.set(x, y, toneAt(ramp, level + spark));
  });
}

export function drawGrass() {
  const canvas = createCanvas(SIZE, SIZE);
  const { grass } = FOREST;
  paintPatches(canvas, { ramp: grass.slice(0, 4), seed: 11, contrast: 0.62, speckle: 0.985 });
  const colors = { l: grass[4], m: grass[3], d: grass[0] };
  scatter(canvas, { count: TUFTS, shapes: TUFT_SHAPES, colors, seed: 21 });
  return canvas;
}

export function drawDirt() {
  const canvas = createCanvas(SIZE, SIZE);
  const { dirt, pebble } = FOREST;
  paintPatches(canvas, { ramp: dirt, seed: 31, contrast: 0.7, speckle: 0.97 });
  const colors = { h: pebble[2], m: pebble[1], d: dirt[0] };
  scatter(canvas, { count: PEBBLES, shapes: PEBBLE_SHAPES, colors, seed: 41 });
  return canvas;
}
