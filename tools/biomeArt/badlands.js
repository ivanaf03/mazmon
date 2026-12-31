import {
  createCanvas,
  fillEllipse,
  fillRect,
  line,
  outline,
  shadeRect,
} from '../capsuleArt/pixelCanvas.js';
import { eachPixel, hash, toneAt } from './brush.js';
import { composeBiome, flat, framesOf, onWall, tall } from './kit/biome.js';
import { FLAME_FRAMES, drawBrazier } from './kit/fire.js';
import { SWAY } from './kit/flora.js';
import { drawMasonryFrame } from './kit/frames.js';
import { CRACKS, PEBBLES, drawSlabs, drawSoil } from './kit/ground.js';
import { drawJoined } from './kit/joined.js';
import { LIQUID_FRAMES, drawChasm } from './kit/liquid.js';
import { castShadow, drawBoulder } from './kit/rock.js';

const INK = 0x2a1512;
const CLAY = [0xa4573c, 0xb26546, 0xc07452, 0xce8662, 0xe2a380];
const MAT = [0xb79a5c, 0xc6aa69, 0xd4ba78, 0xe2ca8c, 0xf0dda8];
const BRICK = [0x6b2a24, 0x87392d, 0xa64d39, 0xc4684a, 0xdf8c66];
const CAP = [0x4b2a24, 0x64392e, 0x7f4c3a, 0x9c644a, 0xbb8262];
const WOOD = [0x3a2119, 0x5b3524, 0x7f4f33, 0xa57147, 0xc99967];
const ROPE = [0x9c2f2f, 0xd8483c, 0xf6efe0, 0xc9b99a];
const LEATHER = [0x5a2018, 0x8a3423, 0xb54e30, 0xd97546, 0xf2a470];
const STEEL = [0x3b3a42, 0x67666f, 0x95959c, 0xc4c5c8, 0xf0f1ef];
const GOLD = [0x7d5314, 0xb8821f, 0xe8b637, 0xffdf78, 0xfff6c8];
const PIT = [0x150a0b, 0x200f0f, 0x2e1614, 0x40201b];

function drawDummy(frame) {
  const canvas = createCanvas(32, 42);
  const lean = SWAY[frame] * 0.6;
  fillRect(canvas, { x: 14, y: 26, width: 4, height: 12 }, WOOD[2]);
  fillRect(canvas, { x: 9, y: 36, width: 14, height: 3 }, WOOD[1]);
  fillEllipse(
    canvas,
    { x: Math.round(16 + lean * 0.5), y: 22, radiusX: 7, radiusY: 8 },
    (x, y, nx, ny) => {
      const straw = hash(x, y >> 2, 1401) > 0.75 ? -0.18 : 0;
      canvas.set(x, y, toneAt(MAT, 0.62 - nx * 0.3 - ny * 0.16 + straw));
    },
  );
  fillRect(canvas, { x: 2, y: 18, width: 28, height: 3 }, WOOD[3]);
  fillEllipse(canvas, { x: Math.round(16 + lean), y: 9, radiusX: 5 }, (x, y, nx, ny) =>
    canvas.set(x, y, toneAt(MAT, 0.66 - (nx + ny) * 0.24)),
  );
  fillRect(canvas, { x: Math.round(10 + lean), y: 6, width: 12, height: 3 }, ROPE[1]);
  line(canvas, { x: 22 + lean, y: 8 }, { x: 27 + lean * 2, y: 12 }, ROPE[1]);
  fillEllipse(canvas, { x: 16, y: 22, radiusX: 3 }, (x, y, nx, ny) =>
    canvas.set(x, y, Math.hypot(nx, ny) > 0.5 ? ROPE[1] : ROPE[2]),
  );
  outline(canvas, INK);
  return castShadow(canvas, INK, { lift: 3, reach: 0.38, height: 2 });
}

function drawBag(frame) {
  const canvas = createCanvas(34, 54);
  const swing = [0, 2, 0, -2][frame];
  fillRect(canvas, { x: 3, y: 3, width: 4, height: 46 }, WOOD[2]);
  fillRect(canvas, { x: 3, y: 3, width: 1, height: 46 }, WOOD[4]);
  fillRect(canvas, { x: 3, y: 3, width: 22, height: 4 }, WOOD[3]);
  line(canvas, { x: 7, y: 14 }, { x: 14, y: 7 }, WOOD[1]);
  line(canvas, { x: 21, y: 7 }, { x: 21 + swing * 0.4, y: 14 }, STEEL[3]);
  for (let row = 0; row < 27; row += 1) {
    const middle = 21 + swing * (0.4 + (row / 27) * 0.8);
    const half = row < 3 || row > 24 ? 5 : 6;
    for (let dx = -half; dx <= half; dx += 1) {
      const band = row === 6 || row === 20 ? 0.3 : 0;
      canvas.set(middle + dx, 14 + row, toneAt(LEATHER, 0.6 - (dx / half) * 0.36 + band));
    }
  }
  fillRect(canvas, { x: 0, y: 48, width: 11, height: 3 }, WOOD[1]);
  outline(canvas, INK);
  return castShadow(canvas, INK, { lift: 3, reach: 0.44, height: 2 });
}

function drawGong(frame) {
  const canvas = createCanvas(48, 54);
  [4, 39].forEach((x) =>
    shadeRect(
      canvas,
      { x, y: 6, width: 5, height: 42 },
      { light: ROPE[1], mid: ROPE[0], dark: BRICK[0] },
    ),
  );
  shadeRect(
    canvas,
    { x: 0, y: 3, width: 48, height: 5 },
    { light: ROPE[1], mid: ROPE[0], dark: BRICK[0] },
  );
  const swing = SWAY[frame];
  [16, 31].forEach((x) => line(canvas, { x, y: 8 }, { x: x + swing, y: 14 }, ROPE[3]));
  fillEllipse(canvas, { x: 23 + swing, y: 26, radiusX: 14 }, (x, y, nx, ny) => {
    const reach = Math.hypot(nx, ny);
    const ring = Math.abs(reach - 0.72) < 0.05 ? -0.3 : 0;
    canvas.set(x, y, toneAt(GOLD, 0.56 - (nx + ny) * 0.28 + ring + (reach < 0.3 ? 0.2 : 0)));
  });
  outline(canvas, INK);
  return castShadow(canvas, INK, { lift: 5, reach: 0.47, height: 3 });
}

function drawDrum() {
  const canvas = createCanvas(38, 42);
  eachPixel({ x: 5, y: 13, width: 28, height: 22 }, (x, y, column, row) => {
    const bulge = Math.sin((row / 22) * Math.PI) * 3;
    const across = (column + 0.5) / 28;
    if (row === 1 || row === 20) canvas.set(x, y, GOLD[2]);
    else canvas.set(x, y, toneAt(LEATHER, 0.62 - (across - 0.3) * 0.7 + bulge * 0.03));
  });
  fillEllipse(canvas, { x: 19, y: 12, radiusX: 14, radiusY: 6 }, (x, y, nx, ny) =>
    canvas.set(x, y, Math.hypot(nx, ny) > 0.86 ? GOLD[1] : ROPE[2]),
  );
  [-1, 0, 1].forEach((turn) => {
    const x = 19 + turn * 5;
    fillEllipse(canvas, { x, y: 12 + (turn === 0 ? -2 : 1), radiusX: 2, radiusY: 1 }, (px, py) =>
      canvas.set(px, py, ROPE[1]),
    );
  });
  [8, 27].forEach((x) => fillRect(canvas, { x, y: 34, width: 3, height: 5 }, WOOD[1]));
  outline(canvas, INK);
  return castShadow(canvas, INK, { lift: 3, reach: 0.44, height: 3 });
}

function drawWeights() {
  const canvas = createCanvas(38, 22);
  fillRect(canvas, { x: 4, y: 9, width: 30, height: 2 }, STEEL[3]);
  [
    [6, 8],
    [10, 6],
    [27, 6],
    [31, 8],
  ].forEach(([x, radius]) =>
    eachPixel({ x: x - 1, y: 10 - radius, width: 3, height: radius * 2 }, (px, py, column, row) =>
      canvas.set(px, py, toneAt(STEEL, 0.55 - (row / (radius * 2)) * 0.4 - column * 0.1)),
    ),
  );
  outline(canvas, INK);
  return castShadow(canvas, INK, { lift: 3, reach: 0.46, height: 2 });
}

function drawArenaRing() {
  const canvas = createCanvas(80, 80);
  eachPixel({ width: 80, height: 80 }, (x, y) => {
    const reach = Math.hypot(x - 39.5, y - 39.5);
    if (reach > 39) return;
    const isRing = Math.abs(reach - 35) < 2;
    const isLine = Math.abs(y - 39.5) < 9 && Math.abs(Math.abs(x - 39.5) - 9) < 1.3;
    const weave = (x + y) % 4 === 0 ? -0.06 : 0;
    canvas.set(
      x,
      y,
      isRing || isLine ? ROPE[2] : toneAt(CLAY, 0.3 + weave - (reach > 37 ? 0.2 : 0)),
    );
  });
  return canvas;
}

function drawBanner(frame) {
  const canvas = createCanvas(22, 32);
  fillRect(canvas, { x: 1, y: 0, width: 19, height: 2 }, WOOD[3]);
  for (let y = 2; y < 29; y += 1) {
    const sway = Math.round(SWAY[(frame + (y >> 3)) % 4] * (y / 29));
    for (let x = 3; x < 18; x += 1) {
      const dx = x - 10;
      const dy = y - 14;
      const isFist =
        (Math.abs(dx) < 5 && dy > -4 && dy < 3) || (Math.abs(dx) < 3 && dy >= 3 && dy < 7);
      const isGap = isFist && dy < 0 && (dx + 5) % 3 === 0;
      canvas.set(
        x + sway,
        y,
        isGap ? ROPE[0] : isFist ? ROPE[2] : y > 25 ? GOLD[2] : x < 6 ? ROPE[1] : ROPE[0],
      );
    }
  }
  return outline(canvas, INK);
}

function drawTiles() {
  const canvas = createCanvas(16, 16);
  [2, 6, 10].forEach((y, index) =>
    shadeRect(
      canvas,
      { x: 2 - (index % 2), y, width: 13, height: 4 },
      { light: BRICK[4], mid: BRICK[3], dark: BRICK[1] },
    ),
  );
  return outline(canvas, INK);
}

function drawPlankBridge() {
  const canvas = createCanvas(48, 56);
  eachPixel({ x: 1, y: 1, width: 46, height: 50 }, (x, y, column, row) => {
    const seam = row % 8 === 7;
    const own = (hash(Math.floor(row / 8), 0, 1411) - 0.5) * 0.3;
    const red = column < 4 || column > 41;
    canvas.set(x, y, red ? ROPE[column % 4 === 0 ? 1 : 0] : seam ? INK : toneAt(WOOD, 0.62 + own));
  });
  return outline(canvas, INK);
}

const ROPES = {
  rise: 10,
  inset: 3,
  ink: INK,
  lit: ROPE[2],
  lip: ROPE[0],
  top: (x, y) => ((x + y) % 6 < 3 ? ROPE[1] : ROPE[2]),
  face: (x, row) => (row % 4 < 2 ? ROPE[row < 4 ? 2 : 1] : WOOD[1]),
};

export function drawBadlands() {
  const floor = drawSoil({
    ramp: CLAY.slice(0, 4),
    seed: 1421,
    details: [
      { count: 8, shapes: CRACKS, colors: { d: BRICK[1] } },
      { count: 9, shapes: PEBBLES, colors: { h: CLAY[4], m: BRICK[3], d: BRICK[0] } },
    ],
  });
  const wall = createCanvas(16, 16);
  shadeRect(
    wall,
    { x: 0, y: 0, width: 16, height: 16 },
    { light: CAP[4], mid: CAP[2], dark: CAP[0] },
  );
  return composeBiome({
    id: 'badlands',
    edges: 'straight',
    shores: 'organic',
    floor,
    path: drawSlabs({
      ramp: MAT,
      joint: WOOD[2],
      seed: 1422,
      width: 32,
      height: 16,
      shift: 16,
      wear: 0.16,
    }),
    wall,
    passage: [INK, CAP[0], CAP[1], MAT[0]],
    gate: { ramp: WOOD, band: [ROPE[0], ROPE[1], ROPE[2]], ink: INK },
    breakable: drawTiles(),
    frame: drawMasonryFrame({
      ramp: BRICK,
      cap: CAP,
      joint: BRICK[0],
      ink: INK,
      trim: CAP[4],
      post: LEATHER,
      seed: 1423,
    }),
    hazard: {
      frameMs: 260,
      bank: 9,
      frames: framesOf(LIQUID_FRAMES, (frame) => drawChasm(frame, { ramp: PIT, mist: 0x59302a })),
    },
    props: {
      dummy: tall(1, 1, framesOf(4, drawDummy), { frameMs: 300 }),
      bag: tall(2, 1, framesOf(4, drawBag), { frameMs: 220 }),
      gong: tall(3, 1, framesOf(4, drawGong), { frameMs: 460 }),
      drum: tall(2, 1, drawDrum()),
      weights: tall(2, 1, drawWeights()),
      brazier: tall(
        1,
        1,
        framesOf(FLAME_FRAMES, (frame) => drawBrazier(frame, { metal: STEEL, ink: INK })),
        {
          frameMs: 120,
        },
      ),
      rock: tall(1, 1, drawBoulder({ ramp: BRICK, ink: INK, seed: 1431 })),
      bigRock: tall(2, 2, drawBoulder({ ramp: BRICK, ink: INK, seed: 1432 }, 2)),
      ropes: tall(1, 1, drawJoined(ROPES), { joins: [] }),
      arenaRing: flat(5, 5, drawArenaRing()),
      plankBridge: flat(3, 3, drawPlankBridge(), { spansHazard: true, drop: 4 }),
      banner: onWall(1, 1, framesOf(4, drawBanner), { frameMs: 280, drop: 12 }),
    },
  });
}
