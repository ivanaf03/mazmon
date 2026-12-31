import {
  createCanvas,
  fillEllipse,
  fillRect,
  line,
  outline,
  shadeRect,
} from '../capsuleArt/pixelCanvas.js';
import { drawRows, eachPixel, hash, toneAt } from './brush.js';
import { composeBiome, flat, framesOf, onWall, tall } from './kit/biome.js';
import { FLAME_FRAMES, paintFlame, paintGlow } from './kit/fire.js';
import { SWAY, drawDeadTree } from './kit/flora.js';
import { drawMasonryFrame } from './kit/frames.js';
import { drawFlagstones, drawSlabs } from './kit/ground.js';
import { drawJoined } from './kit/joined.js';
import { LIQUID_FRAMES, drawChasm } from './kit/liquid.js';
import { castShadow } from './kit/rock.js';
import { drawCrate, paintColumn } from './kit/stone.js';

const INK = 0x0e0d18;
const COBBLE = [0x2f3047, 0x393a54, 0x444663, 0x515374, 0x676a8e];
const ROAD = [0x232335, 0x2b2b40, 0x34344c, 0x3f405b, 0x525474];
const BRICK = [0x2a1f38, 0x3b2b4b, 0x4f3a60, 0x664c78, 0x856696];
const CAP = [0x191827, 0x222134, 0x2d2c43, 0x3b3a56, 0x535275];
const IRON = [0x14141f, 0x262735, 0x3e4052, 0x5f6278, 0x9094ab];
const LAMP = [0xb8641f, 0xf09a34, 0xffc95c, 0xffefb0];
const NEON = [0x7a1f5c, 0xd83a8f, 0xff7ec0, 0xffd8ee];
const CYAN = [0x176a82, 0x2fc0d2, 0x9bf4f2];
const WOOD = [0x261a24, 0x3f2b35, 0x5b4049, 0x7b5a5f, 0xa07d7c];
const PIT = [0x05050b, 0x090913, 0x10101d, 0x191a2b];
const MOON = [0x8d90b8, 0xc3c6e2, 0xf3f4ff];

function drawStreetLamp(frame) {
  const canvas = createCanvas(48, 70);
  paintColumn(canvas, { x: 21, y: 16, width: 5, height: 46 }, { ramp: IRON, flutes: 0 });
  fillRect(canvas, { x: 17, y: 60, width: 13, height: 5 }, IRON[2]);
  fillRect(canvas, { x: 17, y: 60, width: 13, height: 1 }, IRON[4]);
  fillRect(canvas, { x: 15, y: 14, width: 17, height: 2 }, IRON[3]);
  fillRect(canvas, { x: 17, y: 5, width: 13, height: 10 }, LAMP[2]);
  fillRect(canvas, { x: 20, y: 6, width: 7, height: 8 }, LAMP[3]);
  [17, 23, 29].forEach((x) => fillRect(canvas, { x, y: 4, width: 1, height: 11 }, IRON[1]));
  fillRect(canvas, { x: 15, y: 3, width: 17, height: 2 }, IRON[2]);
  fillRect(canvas, { x: 21, y: 0, width: 5, height: 3 }, IRON[3]);
  outline(canvas, INK);
  castShadow(canvas, INK, { lift: 5, reach: 0.24, height: 3 });
  paintGlow(
    canvas,
    { x: 23, y: 10, radius: 21 },
    { color: LAMP[1], frame: frame === 2 ? 1 : 0, alpha: 34 },
  );
  return canvas;
}

function drawLightPool(frame) {
  const canvas = createCanvas(64, 48);
  [30, 22, 14].forEach((radius, index) =>
    fillEllipse(
      canvas,
      { x: 31, y: 23, radiusX: radius, radiusY: Math.round(radius * 0.7) },
      (x, y) => canvas.set(x, y, LAMP[1], [26, 44, 64][index] + (frame === 2 ? -8 : 0)),
    ),
  );
  return canvas;
}

function drawBin(frame) {
  const canvas = createCanvas(24, 34);
  paintColumn(canvas, { x: 4, y: 14, width: 15, height: 15 }, { ramp: IRON, flutes: 4 });
  fillRect(canvas, { x: 3, y: 13, width: 17, height: 2 }, IRON[4]);
  outline(canvas, INK);
  paintFlame(canvas, { x: 11, y: 14, width: 12, height: 12 }, { frame });
  paintGlow(canvas, { x: 11, y: 11, radius: 11 }, { color: LAMP[1], frame });
  return canvas;
}

function drawRaven(frame) {
  const canvas = createCanvas(34, 54);
  shadeRect(
    canvas,
    { x: 6, y: 38, width: 22, height: 11 },
    { light: COBBLE[4], mid: COBBLE[2], dark: ROAD[0] },
  );
  shadeRect(
    canvas,
    { x: 9, y: 30, width: 16, height: 9 },
    { light: COBBLE[4], mid: COBBLE[3], dark: COBBLE[0] },
  );
  fillEllipse(canvas, { x: 16, y: 21, radiusX: 7, radiusY: 9 }, (x, y, nx, ny) =>
    canvas.set(x, y, toneAt(IRON, 0.5 - nx * 0.3 - ny * 0.2)),
  );
  fillEllipse(canvas, { x: 17, y: 9, radiusX: 6, radiusY: 5 }, (x, y, nx, ny) =>
    canvas.set(x, y, toneAt(IRON, 0.55 - (nx + ny) * 0.25)),
  );
  for (let row = 0; row < 5; row += 1)
    fillRect(canvas, { x: 22, y: 8 + row, width: 8 - row * 2, height: 1 }, IRON[4]);
  [
    [10, 14, 4, 28],
    [9, 16, 7, 31],
  ].forEach(([x, y, tx, ty]) => line(canvas, { x, y }, { x: tx, y: ty }, IRON[3]));
  fillRect(canvas, { x: 18, y: 7, width: 2, height: 2 }, frame % 2 ? NEON[3] : NEON[2]);
  outline(canvas, INK);
  return castShadow(canvas, INK, { lift: 5, reach: 0.44, height: 3 });
}

function drawStall() {
  const canvas = createCanvas(56, 54);
  [5, 47].forEach((x) => fillRect(canvas, { x, y: 14, width: 4, height: 34 }, WOOD[2]));
  shadeRect(
    canvas,
    { x: 4, y: 32, width: 48, height: 15 },
    { light: WOOD[4], mid: WOOD[2], dark: WOOD[0] },
  );
  for (let x = 8; x < 52; x += 8) fillRect(canvas, { x, y: 34, width: 1, height: 12 }, WOOD[0]);
  eachPixel({ x: 2, y: 5, width: 52, height: 14 }, (x, y, column, row) => {
    const stripe = Math.floor(column / 7) % 2;
    const scallop = row > 10 && Math.abs((column % 7) - 3) > 13 - row;
    if (scallop) return;
    canvas.set(x, y, stripe ? NEON[row < 3 ? 1 : 0] : MOON[row < 3 ? 1 : 0]);
  });
  [12, 21, 30, 40].forEach((x, index) =>
    fillEllipse(canvas, { x, y: 29, radiusX: 3 }, (px, py, nx) =>
      canvas.set(px, py, [CYAN, NEON, LAMP, CYAN][index][nx < 0 ? 2 : 1]),
    ),
  );
  outline(canvas, INK);
  return castShadow(canvas, INK, { lift: 6, reach: 0.47, height: 4 });
}

function drawManhole(frame) {
  const canvas = createCanvas(20, 22);
  fillEllipse(canvas, { x: 9, y: 14, radiusX: 8, radiusY: 5 }, (x, y, nx, ny) =>
    canvas.set(x, y, Math.hypot(nx, ny) > 0.82 ? IRON[3] : (x + y) % 3 === 0 ? IRON[1] : IRON[2]),
  );
  for (let puff = 0; puff < 3; puff += 1) {
    const rise = (frame * 3 + puff * 4) % 12;
    fillEllipse(canvas, { x: 9 + SWAY[(frame + puff) % 4], y: 12 - rise, radiusX: 2 }, (x, y) =>
      canvas.set(x, y, MOON[1], 90 - rise * 6),
    );
  }
  return canvas;
}

const MOON_SIGN = [
  '..mmmm....',
  '.mm...*...',
  'mm........',
  'mm.....*..',
  '.mm...mm..',
  '..mmmmm...',
];

function drawNeonSign(frame) {
  const canvas = createCanvas(24, 16);
  fillRect(canvas, { x: 1, y: 1, width: 22, height: 13 }, IRON[1]);
  const isOn = frame !== 2;
  drawRows(canvas, { x: 6, y: 4 }, MOON_SIGN, {
    m: isOn ? NEON[2] : NEON[0],
    '*': isOn ? CYAN[2] : CYAN[0],
  });
  outline(canvas, INK);
  if (isOn) paintGlow(canvas, { x: 12, y: 8, radius: 11 }, { color: NEON[1], frame, alpha: 30 });
  return canvas;
}

function drawWindow(frame) {
  const canvas = createCanvas(16, 14);
  fillRect(canvas, { x: 2, y: 1, width: 12, height: 12 }, BRICK[4]);
  fillRect(canvas, { x: 3, y: 2, width: 10, height: 10 }, LAMP[frame === 3 ? 1 : 2]);
  fillRect(canvas, { x: 3, y: 2, width: 4, height: 4 }, LAMP[3]);
  fillRect(canvas, { x: 7, y: 2, width: 2, height: 10 }, BRICK[1]);
  fillRect(canvas, { x: 3, y: 6, width: 10, height: 1 }, BRICK[1]);
  return outline(canvas, INK);
}

function drawPlankBridge() {
  const canvas = createCanvas(48, 56);
  eachPixel({ x: 1, y: 1, width: 46, height: 50 }, (x, y, column, row) => {
    const hole = column % 6 > 2 && row % 6 > 2;
    canvas.set(
      x,
      y,
      column < 3 || column > 42
        ? LAMP[(row >> 2) % 2 ? 1 : 0]
        : hole
          ? INK
          : IRON[(column + row) % 7 === 0 ? 4 : 3],
    );
  });
  return outline(canvas, INK);
}

const FENCE = {
  rise: 13,
  inset: 5,
  ink: INK,
  lit: IRON[4],
  lip: IRON[2],
  top: () => IRON[2],
  face: (x, row) => (x % 4 === 1 ? IRON[4] : row === 3 || row > 10 ? IRON[2] : INK),
};

export function drawDusk() {
  const wall = createCanvas(16, 16);
  shadeRect(
    wall,
    { x: 0, y: 0, width: 16, height: 16 },
    { light: CAP[4], mid: CAP[2], dark: CAP[0] },
  );
  return composeBiome({
    id: 'dusk',
    edges: 'straight',
    floor: drawFlagstones({ ramp: COBBLE, joint: ROAD[0], seed: 1801, cell: 8, wear: 0.34 }),
    path: drawSlabs({ ramp: ROAD, joint: INK, seed: 1802, width: 32, height: 32, wear: 0.24 }),
    wall,
    passage: [INK, CAP[0], CAP[1], ROAD[1]],
    gate: { ramp: IRON, band: [NEON[0], NEON[1], NEON[2]], ink: INK },
    breakable: drawCrate({ ramp: WOOD, ink: INK, metal: IRON[4] }),
    frame: drawMasonryFrame({
      ramp: BRICK,
      cap: CAP,
      joint: BRICK[0],
      ink: INK,
      trim: CAP[4],
      post: IRON,
      seed: 1803,
      brick: { width: 10, height: 5 },
    }),
    hazard: {
      frameMs: 260,
      bank: 9,
      frames: framesOf(LIQUID_FRAMES, (frame) =>
        drawChasm(frame, { ramp: PIT, mist: 0x2d2144, glow: [NEON[0], NEON[2]] }),
      ),
    },
    props: {
      streetLamp: tall(1, 1, framesOf(4, drawStreetLamp), { frameMs: 380 }),
      fireBin: tall(1, 1, framesOf(FLAME_FRAMES, drawBin), { frameMs: 120 }),
      raven: tall(2, 1, framesOf(2, drawRaven), { frameMs: 900 }),
      stall: tall(3, 1, drawStall()),
      crates: tall(2, 1, drawCrateStack()),
      deadTree: tall(1, 1, drawDeadTree({ bark: WOOD, ink: INK, seed: 1811 })),
      fence: tall(1, 1, drawJoined(FENCE), { joins: [] }),
      lightPool: flat(4, 3, framesOf(4, drawLightPool), { frameMs: 380 }),
      manhole: flat(1, 1, framesOf(4, drawManhole), { frameMs: 220 }),
      grateBridge: flat(3, 3, drawPlankBridge(), { spansHazard: true, drop: 4 }),
      neonSign: onWall(1, 1, framesOf(4, drawNeonSign), { frameMs: 420, drop: 0 }),
      window: onWall(1, 1, framesOf(4, drawWindow), { frameMs: 1100, drop: 0 }),
    },
  });
}

function drawCrateStack() {
  const canvas = createCanvas(36, 40);
  const crate = (x, y) =>
    eachPixel({ x, y, width: 16, height: 16 }, (px, py, column, row) => {
      const isEdge = column < 2 || column > 13 || row < 2 || row > 13;
      const isBrace = Math.abs(column - row) < 2;
      const grain = hash(px, py >> 2, 1821) > 0.8 ? -0.15 : 0;
      canvas.set(
        px,
        py,
        column === 0 || row === 0 || column === 15 || row === 15
          ? INK
          : isEdge || isBrace
            ? WOOD[4]
            : toneAt(WOOD, 0.45 + grain),
      );
    });
  crate(2, 20);
  crate(18, 20);
  crate(10, 5);
  outline(canvas, INK);
  return castShadow(canvas, INK, { lift: 5, reach: 0.48, height: 4 });
}
