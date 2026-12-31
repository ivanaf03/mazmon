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
import { FLAME_FRAMES, drawBrazier, drawCandles, drawWallTorch, paintGlow } from './kit/fire.js';
import { SWAY, drawDeadTree } from './kit/flora.js';
import { drawMasonryFrame } from './kit/frames.js';
import { BLOCK, CRACKS, drawFlagstones } from './kit/ground.js';
import { drawJoined } from './kit/joined.js';
import { LIQUID_FRAMES, drawChasm } from './kit/liquid.js';
import { castShadow } from './kit/rock.js';
import { drawGrave, drawPillar, drawRuneRing, drawUrn } from './kit/stone.js';
import { scatter } from './kit/ground.js';

const INK = 0x14111f;
const SLAB = [0x413d55, 0x4c4863, 0x585471, 0x66627f, 0x7d7a96];
const JOINT = 0x2c2940;
const RUG = [0x431b45, 0x5a2459, 0x702d6c, 0x8c3f83];
const TRIM = [0x9c7a3a, 0xd9b45c];
const BRICK = [0x2d2a42, 0x3a3753, 0x4a4767, 0x5e5b7d, 0x7c7a9a];
const CAP = [0x242136, 0x302c46, 0x3d3957, 0x4d486a, 0x676285];
const TOMB = [0x4a4d62, 0x656980, 0x858a9e, 0xa9aebd, 0xd1d5dc];
const SPIRIT = [0x2a3f9c, 0x3f6ad8, 0x5fa5f2, 0x9fdcff, 0xf0fcff];
const WAX = [0x9b927e, 0xd8cfb8, 0xfbf5e4];
const METAL = [0x23222e, 0x3d3c4c, 0x5f5e70, 0x8b8a9c, 0xc0bfcc];
const WOOD = [0x271a1c, 0x40292a, 0x5c3c39, 0x7b534b, 0x9d7264];
const PIT = [0x07060e, 0x0d0b18, 0x151225, 0x1f1a34];
const MOSS = [0x3f6b5c, 0x6a9c80];

function drawRug() {
  const canvas = createCanvas(BLOCK, BLOCK);
  eachPixel({ width: BLOCK, height: BLOCK }, (x, y) => {
    const cell = Math.abs((x % 16) - 7.5) + Math.abs((y % 16) - 7.5);
    const isDiamond = Math.abs(cell - 6) < 0.8;
    const isHeart = cell < 1.6;
    const weave = (hash(x, y, 1501) - 0.5) * 0.2 + (y % 2 === 0 ? 0.05 : -0.05);
    canvas.set(x, y, isHeart ? TRIM[0] : isDiamond ? RUG[3] : toneAt(RUG.slice(0, 3), 0.5 + weave));
  });
  return canvas;
}

function drawCoffin(frame) {
  const canvas = createCanvas(34, 48);
  const halves = (row) => (row < 11 ? 7 + row * 0.55 : 13 - (row - 11) * 0.2);
  for (let row = 0; row < 38; row += 1) {
    const half = halves(row);
    for (let dx = -half; dx <= half; dx += 1) {
      const edge = Math.abs(dx) > half - 2 || row < 2 || row > 35;
      const grain = hash(Math.round(dx + 20), row >> 3, 1511) > 0.75 ? -0.15 : 0;
      canvas.set(
        16 + dx,
        4 + row,
        edge ? WOOD[4] : toneAt(WOOD, 0.55 - (dx / half) * 0.22 + grain),
      );
    }
  }
  fillRect(canvas, { x: 15, y: 12, width: 3, height: 17 }, TRIM[1]);
  fillRect(canvas, { x: 11, y: 17, width: 11, height: 3 }, TRIM[1]);
  outline(canvas, INK);
  castShadow(canvas, INK, { lift: 5, reach: 0.46, height: 4 });
  paintGlow(canvas, { x: 16, y: 26, radius: 15 }, { color: SPIRIT[2], frame, alpha: 14 });
  return canvas;
}

function drawAngel() {
  const canvas = createCanvas(40, 56);
  shadeRect(
    canvas,
    { x: 8, y: 42, width: 24, height: 9 },
    { light: TOMB[4], mid: TOMB[2], dark: TOMB[0] },
  );
  [-1, 1].forEach((side) => {
    for (let feather = 0; feather < 7; feather += 1) {
      const from = { x: 20 + side * 4, y: 18 + feather };
      const to = { x: 20 + side * (17 - feather * 1.3), y: 8 + feather * 4.4 };
      [0, 1, 2].forEach((thick) =>
        line(
          canvas,
          { ...from, y: from.y + thick },
          { ...to, y: to.y + thick },
          TOMB[side < 0 ? 4 - thick : 3 - thick],
        ),
      );
    }
  });
  for (let row = 0; row < 28; row += 1) {
    const half = 5 + row * 0.16;
    for (let dx = -half; dx <= half; dx += 1) {
      const fold = Math.round(dx + 20) % 4 === 0 ? -0.2 : 0;
      canvas.set(20 + dx, 15 + row, toneAt(TOMB, 0.62 - (dx / half) * 0.3 + fold));
    }
  }
  fillEllipse(canvas, { x: 20, y: 11, radiusX: 4, radiusY: 5 }, (x, y, nx, ny) =>
    canvas.set(x, y, toneAt(TOMB, 0.7 - (nx + ny) * 0.25)),
  );
  fillRect(canvas, { x: 17, y: 22, width: 6, height: 5 }, TOMB[4]);
  outline(canvas, INK);
  return castShadow(canvas, INK, { lift: 5, reach: 0.42, height: 4 });
}

function drawWisp(frame) {
  const canvas = createCanvas(24, 34);
  const bob = SWAY[frame] * 1.5;
  for (let row = 0; row < 18; row += 1) {
    const share = row / 18;
    const half = Math.sin(Math.min(1, share * 1.5) * Math.PI * 0.6) * 6 * (1 - share * 0.25);
    const wave = Math.sin(row / 3 + frame * 1.57) * (1 - share) * 3;
    for (let dx = -half; dx <= half; dx += 1) {
      const heat = 1 - Math.abs(dx) / (half + 1);
      canvas.set(12 + dx + wave, 4 + row + bob, toneAt(SPIRIT, heat * 0.7 + share * 0.3), 235);
    }
  }
  [10, 14].forEach((x) =>
    fillRect(canvas, { x, y: Math.round(16 + bob), width: 1, height: 3 }, INK),
  );
  paintGlow(canvas, { x: 12, y: 15, radius: 11 }, { color: SPIRIT[2], frame, alpha: 30 });
  return canvas;
}

const NICHE_SKULL = ['.www.', 'wwwww', 'wkwkw', 'wwkww', '.w.w.'];

function drawNiche(frame) {
  const canvas = createCanvas(18, 16);
  fillRect(canvas, { x: 2, y: 3, width: 14, height: 13 }, INK);
  fillEllipse(canvas, { x: 9, y: 5, radiusX: 7, radiusY: 4 }, (x, y) => canvas.set(x, y, INK));
  drawRows(canvas, { x: 7, y: 9 }, NICHE_SKULL, { w: WAX[1], k: frame === 0 ? INK : SPIRIT[3] });
  fillRect(canvas, { x: 1, y: 14, width: 16, height: 2 }, BRICK[4]);
  return canvas;
}

function drawWeb() {
  const canvas = createCanvas(16, 16);
  [0, 5, 10, 15].forEach((end) => line(canvas, { x: 0, y: 0 }, { x: 15, y: end }, TOMB[4], 150));
  [4, 8, 12].forEach((reach) =>
    [0, 1, 2].forEach((part) => {
      const from = { x: reach, y: (reach * part) / 3 };
      line(canvas, from, { x: reach, y: (reach * (part + 1)) / 3 }, TOMB[4], 110);
    }),
  );
  return canvas;
}

function drawBridge() {
  const canvas = createCanvas(48, 56);
  eachPixel({ x: 1, y: 1, width: 46, height: 49 }, (x, y, column, row) => {
    const seam = row % 12 === 11 || (column + (Math.floor(row / 12) % 2) * 8) % 16 === 15;
    const own = (hash(column >> 4, Math.floor(row / 12), 1521) - 0.5) * 0.3;
    canvas.set(x, y, seam ? JOINT : toneAt(SLAB, 0.62 + own));
  });
  fillRect(canvas, { x: 1, y: 50, width: 46, height: 5 }, BRICK[0]);
  return outline(canvas, INK);
}

const RAILING = {
  rise: 12,
  inset: 5,
  ink: INK,
  lit: METAL[4],
  lip: METAL[2],
  top: () => METAL[2],
  face: (x, row) => (x % 4 === 1 ? METAL[3] : row > 9 ? METAL[2] : INK),
};

export function drawCrypt() {
  const floor = drawFlagstones({ ramp: SLAB, joint: JOINT, seed: 1531, wear: 0.24 });
  scatter(floor, { count: 5, shapes: CRACKS, colors: { d: JOINT }, seed: 1532 });
  const wall = createCanvas(16, 16);
  shadeRect(
    wall,
    { x: 0, y: 0, width: 16, height: 16 },
    { light: CAP[4], mid: CAP[2], dark: CAP[0] },
  );
  return composeBiome({
    id: 'crypt',
    edges: 'straight',
    floor,
    path: drawRug(),
    wall,
    passage: [INK, CAP[0], CAP[1], RUG[0]],
    gate: { ramp: METAL, band: [SPIRIT[0], SPIRIT[1], SPIRIT[3]], ink: INK },
    breakable: drawUrn({ ramp: TOMB, ink: INK, band: SPIRIT[2] }),
    frame: drawMasonryFrame({
      ramp: BRICK,
      cap: CAP,
      joint: BRICK[0],
      ink: INK,
      trim: CAP[4],
      post: TOMB,
      seed: 1533,
    }),
    hazard: {
      frameMs: 240,
      bank: 9,
      frames: framesOf(LIQUID_FRAMES, (frame) =>
        drawChasm(frame, { ramp: PIT, mist: 0x2c2650, glow: [SPIRIT[1], SPIRIT[3]] }),
      ),
    },
    props: {
      grave: tall(
        1,
        1,
        drawGrave({ ramp: TOMB, ink: INK, mark: TOMB[0], seed: 1541, moss: MOSS[1] }),
      ),
      coffin: tall(2, 2, framesOf(4, drawCoffin), { frameMs: 320 }),
      angel: tall(2, 1, drawAngel()),
      pillar: tall(1, 1, drawPillar({ ramp: TOMB, ink: INK, moss: MOSS, seed: 4 })),
      brokenPillar: tall(
        1,
        1,
        drawPillar({ ramp: TOMB, ink: INK, broken: true, moss: MOSS, seed: 5 }),
      ),
      brazier: tall(
        1,
        1,
        framesOf(FLAME_FRAMES, (frame) =>
          drawBrazier(frame, { metal: METAL, ink: INK, ramp: SPIRIT }),
        ),
        { frameMs: 130 },
      ),
      deadTree: tall(1, 1, drawDeadTree({ bark: WOOD, ink: INK, seed: 1542 })),
      railing: tall(1, 1, drawJoined(RAILING), { joins: [] }),
      wisp: flat(1, 1, framesOf(4, drawWisp), { frameMs: 260 }),
      candles: flat(
        1,
        1,
        framesOf(FLAME_FRAMES, (frame) =>
          drawCandles(frame, {
            wax: WAX,
            ink: INK,
            spots: [
              { x: 3, y: 19, height: 6 },
              { x: 8, y: 21, height: 9 },
              { x: 13, y: 20, height: 4 },
            ],
          }),
        ),
        { frameMs: 150 },
      ),
      seal: flat(
        3,
        3,
        framesOf(4, (frame) =>
          drawRuneRing(frame, { stone: BRICK, glow: SPIRIT.slice(1), marks: 6 }),
        ),
        {
          frameMs: 360,
        },
      ),
      web: flat(1, 1, drawWeb()),
      bridge: flat(3, 3, drawBridge(), { spansHazard: true, drop: 5 }),
      niche: onWall(1, 1, framesOf(2, drawNiche), { frameMs: 900, drop: 0 }),
      torch: onWall(
        1,
        1,
        framesOf(FLAME_FRAMES, (frame) =>
          drawWallTorch(frame, { metal: METAL, ink: INK, ramp: SPIRIT }),
        ),
        { frameMs: 130, drop: 8 },
      ),
    },
  });
}
