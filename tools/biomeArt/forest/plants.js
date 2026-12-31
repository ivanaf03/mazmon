import { createCanvas, fillEllipse, outline } from '../../capsuleArt/pixelCanvas.js';
import { drawRows, eachPixel, groundShadow, hash, toneAt } from '../brush.js';
import { paintFoliage } from '../foliage.js';
import { FOREST } from './palette.js';

const OAK = { width: 48, height: 52 };
const TRUNK = { left: 18, right: 30, top: 32, bottom: 48 };
const SWAY = [0, 1, 0, -1];
const CROWN = [
  { x: 24, y: 28, radius: 12, front: 0 },
  { x: 12, y: 25, radius: 10, front: 0.1 },
  { x: 36, y: 25, radius: 10, front: 0.1 },
  { x: 16, y: 14, radius: 11, front: 0.2, lift: 0.04 },
  { x: 32, y: 14, radius: 11, front: 0.2, lift: 0.02 },
  { x: 24, y: 19, radius: 12, front: 0.45, lift: 0.08 },
];
const SHADOW = { color: FOREST.shadow, alpha: 90 };

function paintTrunk(canvas) {
  const { left, right, top, bottom } = TRUNK;
  for (let y = top; y < bottom; y += 1) {
    const flare = Math.max(0, y - bottom + 5);
    for (let x = left - flare; x < right + flare; x += 1) {
      const across = (x - left + flare) / (right - left + flare * 2);
      const groove = hash(x, Math.floor(y / 5), 61) > 0.72 ? -0.22 : 0;
      const shade = y < top + 5 ? -0.25 : 0;
      canvas.set(x, y, toneAt(FOREST.bark, 0.85 - across * 0.7 + groove + shade));
    }
  }
}

export function drawOak(frame) {
  const canvas = createCanvas(OAK.width, OAK.height);
  const sway = SWAY[frame];
  paintTrunk(canvas);
  const crown = CROWN.map((clump) => ({ ...clump, x: clump.x + (clump.y < 20 ? sway : 0) }));
  paintFoliage(canvas, crown, { ramp: FOREST.crown, seed: 71 });
  outline(canvas, FOREST.ink);
  groundShadow(canvas, { x: 25, y: 46, radiusX: 21, radiusY: 6 }, SHADOW);
  return canvas;
}

const GRASS_BLADES = 13;
const FLOWER_SPOTS = [
  { x: 2, y: 4 },
  { x: 9, y: 2 },
  { x: 6, y: 9 },
  { x: 12, y: 9 },
  { x: 1, y: 11 },
];
const FLOWER = ['.p.', 'pcp', 'qpq'];
const STEM = ['.s.', 'ss.'];

export function drawFlowers(frame, seed) {
  const canvas = createCanvas(16, 16);
  FLOWER_SPOTS.forEach((spot, index) => {
    const petal = FOREST.petals[Math.floor(hash(index, seed, 81) * FOREST.petals.length)];
    const lean = frame === 1 && index % 2 === 0 ? 1 : 0;
    const colors = { p: petal, c: FOREST.bloom, q: FOREST.leaves[4], s: FOREST.leaves[2] };
    drawRows(canvas, { x: spot.x, y: spot.y + 3 }, STEM, colors);
    drawRows(canvas, { x: spot.x + lean, y: spot.y }, FLOWER, colors);
  });
  return canvas;
}

export function drawTallGrass(frame) {
  const canvas = createCanvas(16, 16);
  const { leaves, grass } = FOREST;
  for (let blade = 0; blade < GRASS_BLADES; blade += 1) {
    const root = { x: 2 + ((blade * 5) % 11), y: 9 + Math.floor((blade * 6) / GRASS_BLADES) };
    const tall = 6 + Math.floor(hash(blade, 0, 91) * 5);
    const bend = (hash(blade, 1, 91) - 0.5) * 6 + SWAY[frame];
    for (let step = 0; step < tall; step += 1) {
      const x = root.x + bend * (step / tall) ** 2;
      const isTip = step > tall - 3;
      canvas.set(x, root.y - step, isTip ? grass[4] : leaves[4]);
      canvas.set(x + 1, root.y - step, isTip ? leaves[4] : leaves[2]);
    }
  }
  return canvas;
}

const MUSHROOMS = [
  '...rrr......',
  '..rRwRr.....',
  '.rRRRRwr....',
  '.rwRRRRr....',
  '..dccCd.rrr.',
  '...cC..rRwRr',
  '...cC..dcCd.',
  '...cC...cC..',
];

export function drawMushrooms() {
  const canvas = createCanvas(16, 16);
  const [dark, red, light, cream] = FOREST.mushroom;
  const colors = { r: red, R: light, w: cream, d: dark, c: cream, C: FOREST.dirt[3] };
  drawRows(canvas, { x: 2, y: 5 }, MUSHROOMS, colors);
  outline(canvas, FOREST.ink);
  groundShadow(canvas, { x: 8, y: 13, radiusX: 7, radiusY: 2.5 }, SHADOW);
  return canvas;
}

export function drawBush() {
  const canvas = createCanvas(16, 16);
  const clumps = [
    { x: 5, y: 9, radius: 5 },
    { x: 11, y: 9, radius: 5 },
    { x: 8, y: 6.5, radius: 5.5, front: 0.3, lift: 0.08 },
  ];
  paintFoliage(canvas, clumps, { ramp: FOREST.crown, seed: 101 });
  outline(canvas, FOREST.ink);
  const berries = [
    [5, 5],
    [10, 7],
    [7, 10],
    [12, 11],
    [3, 9],
  ];
  berries.forEach(([x, y]) => {
    canvas.set(x, y, FOREST.mushroom[2]);
    canvas.set(x + 1, y, FOREST.mushroom[1]);
    canvas.set(x, y + 1, FOREST.mushroom[1]);
    canvas.set(x + 1, y + 1, FOREST.mushroom[0]);
  });
  return canvas;
}

export function drawStump() {
  const canvas = createCanvas(24, 22);
  eachPixel({ x: 4, y: 8, width: 16, height: 11 }, (x, y, column) => {
    const groove = hash(x, 0, 103) > 0.7 ? -0.2 : 0;
    canvas.set(x, y, toneAt(FOREST.bark, 0.8 - (column / 16) * 0.65 + groove));
  });
  fillEllipse(canvas, { x: 12, y: 8, radiusX: 8, radiusY: 4 }, (x, y, nx, ny) => {
    const ring = Math.floor(Math.hypot(nx, ny) * 4) % 2;
    canvas.set(x, y, FOREST.wood[ring === 0 ? 4 : 3]);
  });
  [
    [5, 12],
    [6, 13],
    [5, 13],
    [15, 16],
    [16, 16],
    [16, 15],
  ].forEach(([x, y]) => canvas.set(x, y, FOREST.leaves[4]));
  outline(canvas, FOREST.ink);
  groundShadow(canvas, { x: 13, y: 18, radiusX: 11, radiusY: 3.5 }, SHADOW);
  return canvas;
}

const FERN_LEAVES = [-1.35, -0.85, -0.3, 0.3, 0.85, 1.35];

export function drawFern() {
  const canvas = createCanvas(20, 16);
  FERN_LEAVES.forEach((lean, index) => {
    for (let step = 0; step < 9; step += 1) {
      const x = 10 + Math.sin(lean) * step;
      const y = 13 - Math.cos(lean) * step * 1.1 + (step / 9) ** 2 * Math.abs(lean) * 3;
      const color = FOREST.leaves[index % 2 === 0 ? 4 : 3];
      canvas.set(x, y, FOREST.leaves[5]);
      canvas.set(x - 1, y + 1, color);
      canvas.set(x + 1, y + 1, FOREST.leaves[2]);
    }
  });
  return canvas;
}
