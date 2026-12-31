import {
  createCanvas,
  fillEllipse,
  fillRect,
  line,
  outline,
} from '../../capsuleArt/pixelCanvas.js';
import { eachPixel, hash, toneAt } from '../brush.js';
import { composeBiome, flat, framesOf, onWall, tall } from '../kit/biome.js';
import { drawWallTile, finish, paintBlock } from '../kit/decor.js';
import { FLAME_FRAMES, drawBrazier, drawCandles, paintFlame, paintGlow } from '../kit/fire.js';
import { SWAY, drawBlades, drawDeadTree } from '../kit/flora.js';
import { drawMasonryFrame } from '../kit/frames.js';
import { CRACKS, drawFlagstones, drawSoil, scatter } from '../kit/ground.js';
import { LIQUID_FRAMES, drawWaves } from '../kit/liquid.js';
import { drawRuneRing, drawUrn } from '../kit/stone.js';

const INK = 0x15101f;
const SLAB = [0x37304d, 0x423a5a, 0x4e4668, 0x5d5578, 0x757092];
const JOINT = 0x241d38;
const PATH = [0x2a2440, 0x322b4b, 0x3b3357, 0x473e66, 0x5b527d];
const BRICK = [0x231b38, 0x31274b, 0x42365f, 0x574a78, 0x786a9b];
const CAP = [0x1d1730, 0x281f3f, 0x352b51, 0x463a67, 0x635687];
const ROCK = [0x55495a, 0x6f6071, 0x8b7b8a, 0xaa9ba6, 0xd0c5cb];
const SOUL = [0x2b6b3d, 0x3fa455, 0x6fdd6d, 0xb9fb94, 0xf4ffdc];
const VIOLET = [0x44207a, 0x6b35b4, 0x9a5ae2, 0xc797fa, 0xf1deff];
const IRON = [0x231f2e, 0x3b3547, 0x5a5266, 0x857c90, 0xb8b0c0];
const WAX = [0x8b8272, 0xd2c9b2, 0xf8f1de];
const BARK = [0x1f1826, 0x332838, 0x4a3b4d, 0x655366, 0x877586];
const MIRE = [0x1c3d2e, 0x27563b, 0x34734a, 0x57a862, 0xb0f29a];
const ROPE = [0x8a6b42, 0xc9a56b, 0xeed6a0];

function paintSpiritFace(canvas, { x, y }, color) {
  line(canvas, { x: x - 5, y: y - 3 }, { x: x - 1, y: y - 1 }, color);
  line(canvas, { x: x + 5, y: y - 3 }, { x: x + 1, y: y - 1 }, color);
  for (let dx = -6; dx <= 6; dx += 1)
    canvas.set(x + dx, y + 3 + Math.round(Math.sin(dx) * 1.2), color);
}

function drawOddKeystone(frame) {
  const canvas = createCanvas(56, 74);
  paintBlock(canvas, { x: 8, y: 54, width: 39, top: 6, front: 8 }, BRICK);
  for (let row = 0; row < 36; row += 1) {
    const share = row / 36;
    const half = 7 + Math.sin(share * Math.PI * 0.8) * 9 - hash(row >> 2, 1, 2401) * 3;
    for (let dx = -half; dx <= half; dx += 1) {
      const chip = (hash(Math.round(dx + 40) >> 2, row >> 2, 2402) - 0.5) * 0.3;
      canvas.set(27 + dx, 20 + row, toneAt(ROCK, 0.62 - (dx / half) * 0.3 - share * 0.15 + chip));
    }
  }
  line(canvas, { x: 27, y: 20 }, { x: 24, y: 32 }, INK);
  line(canvas, { x: 24, y: 32 }, { x: 29, y: 40 }, INK);
  paintSpiritFace(canvas, { x: 27, y: 44 }, SOUL[frame % 2 ? 2 : 3]);
  eachPixel({ x: 10, y: 50, width: 35, height: 3 }, (x, y, column, row) =>
    canvas.set(x, y, ROPE[(column + row) % 4 === 0 ? 0 : row === 0 ? 2 : 1]),
  );
  outline(canvas, INK);
  finish(canvas, INK, { height: 5 });
  paintFlame(canvas, { x: 27, y: 22, width: 18, height: 18 }, { frame, ramp: VIOLET });
  paintGlow(canvas, { x: 27, y: 28, radius: 26 }, { color: VIOLET[2], frame, alpha: 22 });
  return canvas;
}

function drawSoulStone(seed) {
  return (frame) => {
    const canvas = createCanvas(24, 42);
    for (let row = 0; row < 28; row += 1) {
      const half = Math.min(7, 3 + row * 0.6) - (hash(row >> 2, 0, seed) > 0.6 ? 1 : 0);
      for (let dx = -half; dx <= half; dx += 1)
        canvas.set(11 + dx, 8 + row, toneAt(SLAB, 0.75 - (dx / half) * 0.35 - row * 0.008));
    }
    const glow = SOUL[[1, 2, 3, 2][(frame + seed) % 4]];
    [13, 19, 25].forEach((y, index) => {
      fillRect(canvas, { x: 9, y, width: 5, height: 1 }, glow);
      fillRect(canvas, { x: 9 + ((index * 2 + seed) % 5), y: y + 1, width: 1, height: 3 }, glow);
    });
    return finish(canvas, INK, { height: 3 });
  };
}

function drawWisp(ramp) {
  return (frame) => {
    const canvas = createCanvas(24, 32);
    const y = 24 + SWAY[frame];
    paintFlame(canvas, { x: 11, y, width: 11, height: 17 }, { frame, ramp });
    [9, 13].forEach((x) => fillRect(canvas, { x, y: y - 6, width: 1, height: 3 }, INK));
    paintGlow(canvas, { x: 11, y: 17, radius: 11 }, { color: ramp[2], frame, alpha: 30 });
    return canvas;
  };
}

function drawOfferings() {
  const canvas = createCanvas(38, 32);
  paintBlock(canvas, { x: 2, y: 13, width: 33, top: 7, front: 7 }, BRICK);
  [
    [8, 12, ROPE],
    [18, 11, VIOLET],
    [28, 12, SOUL],
  ].forEach(([x, y, ramp]) =>
    fillEllipse(canvas, { x, y, radiusX: 4, radiusY: 3 }, (px, py, nx, ny) =>
      canvas.set(px, py, toneAt(ramp, 0.6 - (nx + ny) * 0.3)),
    ),
  );
  return finish(canvas, INK, { height: 3 });
}

const SEAL_MARKS = 12;

function drawSealCircle(frame) {
  const size = 144;
  const canvas = createCanvas(size, size);
  const middle = (size - 1) / 2;
  const lit = SOUL[[1, 2, 3, 2][frame]];
  eachPixel({ width: size, height: size }, (x, y) => {
    const dx = (x - middle) / middle;
    const dy = (y - middle) / middle;
    const reach = Math.hypot(dx, dy);
    if (reach > 1) return;
    const angle = Math.atan2(dy, dx);
    const swirl = Math.sin(angle * 3 + reach * 9);
    const isRing = Math.abs(reach - 0.97) < 0.018 || Math.abs(reach - 0.76) < 0.014;
    const isMark =
      reach > 0.8 && reach < 0.92 && Math.abs(Math.sin((angle * SEAL_MARKS) / 2)) < 0.14;
    const isSwirl = reach > 0.25 && reach < 0.72 && Math.abs(swirl) < 0.16;
    if (isRing || isMark) return canvas.set(x, y, lit);
    if (isSwirl) return canvas.set(x, y, VIOLET[[0, 1, 2, 1][frame]]);
    canvas.set(x, y, toneAt(PATH, 0.4 + (hash(x, y, 2411) - 0.5) * 0.14));
  });
  return canvas;
}

function drawTalisman() {
  const canvas = createCanvas(32, 22);
  for (let x = 0; x < 32; x += 1) {
    const y = 3 + Math.sin((x / 32) * Math.PI) * 4;
    canvas.set(x, y, ROPE[1]);
    canvas.set(x, y + 1, ROPE[0]);
  }
  [6, 15, 24].forEach((x) => {
    fillRect(canvas, { x, y: 7, width: 5, height: 10 }, WAX[2]);
    fillRect(canvas, { x: x + 2, y: 9, width: 1, height: 6 }, VIOLET[1]);
    fillRect(canvas, { x: x + 1, y: 11, width: 3, height: 1 }, VIOLET[1]);
  });
  return outline(canvas, INK);
}

function drawEyeNiche(frame) {
  const canvas = createCanvas(18, 16);
  fillEllipse(canvas, { x: 8, y: 7, radiusX: 7, radiusY: 5 }, (x, y) => canvas.set(x, y, INK));
  const open = frame === 0 ? 3 : 1;
  fillEllipse(canvas, { x: 8, y: 7, radiusX: 5, radiusY: open }, (x, y) =>
    canvas.set(x, y, SOUL[Math.abs(x - 8) < 2 ? 3 : 1]),
  );
  fillRect(canvas, { x: 8, y: 7 - open + 1, width: 1, height: open * 2 - 1 }, INK);
  return canvas;
}

export function drawKeystone() {
  const floor = drawFlagstones({ ramp: SLAB, joint: JOINT, seed: 2421, wear: 0.26 });
  scatter(floor, { count: 7, shapes: CRACKS, colors: { d: JOINT }, seed: 2422 });
  return composeBiome({
    id: 'keystone',
    edges: 'straight',
    floor,
    path: drawSoil({ ramp: PATH, seed: 2423, contrast: 0.5 }),
    wall: drawWallTile(CAP),
    passage: [INK, CAP[0], CAP[1], PATH[0]],
    gate: { ramp: IRON, band: [SOUL[0], SOUL[1], SOUL[3]], ink: INK },
    breakable: drawUrn({ ramp: ROCK, ink: INK, band: VIOLET[1] }),
    frame: drawMasonryFrame({
      ramp: BRICK,
      cap: CAP,
      joint: BRICK[0],
      ink: INK,
      trim: CAP[4],
      post: ROCK,
      seed: 2424,
      brick: { width: 14, height: 7 },
    }),
    hazard: {
      frameMs: 260,
      bank: 6,
      frames: framesOf(LIQUID_FRAMES, (frame) => drawWaves(frame, { ramp: MIRE, seed: 2425 })),
    },
    props: {
      oddKeystone: tall(2, 2, framesOf(FLAME_FRAMES, drawOddKeystone), { frameMs: 170 }),
      soulStone: tall(1, 1, framesOf(4, drawSoulStone(1)), { frameMs: 300 }),
      runeStone: tall(1, 1, framesOf(4, drawSoulStone(2)), { frameMs: 300 }),
      offerings: tall(2, 1, drawOfferings()),
      deadTree: tall(1, 1, drawDeadTree({ bark: BARK, ink: INK, seed: 2431 })),
      brazier: tall(
        1,
        1,
        framesOf(FLAME_FRAMES, (frame) =>
          drawBrazier(frame, { metal: IRON, ink: INK, ramp: SOUL }),
        ),
        { frameMs: 130 },
      ),
      sealCircle: flat(9, 9, framesOf(4, drawSealCircle), { frameMs: 340 }),
      smallSeal: flat(
        3,
        3,
        framesOf(4, (frame) =>
          drawRuneRing(frame, { stone: PATH, glow: VIOLET.slice(1), marks: 5 }),
        ),
        { frameMs: 340 },
      ),
      soul: flat(1, 1, framesOf(FLAME_FRAMES, drawWisp(SOUL)), { frameMs: 180 }),
      grudge: flat(1, 1, framesOf(FLAME_FRAMES, drawWisp(VIOLET)), { frameMs: 200 }),
      candles: flat(
        1,
        1,
        framesOf(FLAME_FRAMES, (frame) =>
          drawCandles(frame, {
            wax: WAX,
            ink: INK,
            ramp: SOUL,
            spots: [
              { x: 3, y: 20, height: 8 },
              { x: 9, y: 21, height: 5 },
              { x: 14, y: 19, height: 10 },
            ],
          }),
        ),
        { frameMs: 150 },
      ),
      blades: flat(
        1,
        1,
        framesOf(4, (frame) =>
          drawBlades(frame, { colors: [SLAB[0], VIOLET[0], VIOLET[1]], seed: 2432, count: 9 }),
        ),
        { frameMs: 380 },
      ),
      talisman: onWall(2, 1, drawTalisman(), { drop: 6 }),
      eye: onWall(1, 1, framesOf(2, drawEyeNiche), { frameMs: 1200, drop: 0 }),
    },
  });
}
