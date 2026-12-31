import {
  createCanvas,
  fillEllipse,
  fillRect,
  line,
  outline,
} from '../../capsuleArt/pixelCanvas.js';
import { eachPixel, hash, toneAt } from '../brush.js';
import { paintFoliage } from '../foliage.js';
import { composeBiome, flat, framesOf, onWall, tall } from '../kit/biome.js';
import { drawPool, drawWallTile, finish, paintBlock, waterAt } from '../kit/decor.js';
import { SWAY, drawBlades, drawBlossoms, drawTree } from '../kit/flora.js';
import { drawMasonryFrame } from '../kit/frames.js';
import { TUFTS, drawSlabs, drawSoil } from '../kit/ground.js';
import { LIQUID_FRAMES, drawWaves } from '../kit/liquid.js';
import { castShadow } from '../kit/rock.js';
import { paintColumn, paintOrb } from '../kit/stone.js';

const INK = 0x1c2420;
const GRASS = [0x4b8a45, 0x589a4c, 0x68aa55, 0x7bba61, 0x9bd07b];
const BRICKS = [0xa3694c, 0xb97d5a, 0xcb926b, 0xdca880, 0xf0c8a3];
const MORTAR = 0x81503b;
const SOIL = [0x4a2f25, 0x5b3b2d, 0x6d4937, 0x805845, 0x9c725a];
const FRAME = [0xa7b5ae, 0xcad5cd, 0xe4ece4, 0xf6faf4, 0xffffff];
const GLASS = [0x6fb6b8, 0x8fd0cd, 0xb1e4de, 0xd5f5ee, 0xffffff];
const WOOD = [0x4a3022, 0x674430, 0x875c40, 0xa77a55, 0xc99d74];
const LEAF = [0x1d4a2c, 0x2b6438, 0x3d8145, 0x5a9e53, 0x83bd68, 0xb2da87];
const TIN = [0x3f5e74, 0x587e96, 0x79a2b6, 0xa6c8d4, 0xe0f1f4];
const BERRIES = [
  [0x7d1f33, 0xc23347, 0xf06a68, 0xffc0ae],
  [0x274a9e, 0x3f74d0, 0x74a9f2, 0xd3eaff],
  [0x9a6a12, 0xe0a426, 0xffd65c, 0xfff6c4],
  [0x4f2a80, 0x7c48b5, 0xad7fe0, 0xe8d3ff],
];
const LAKE = [0x3b8ea6, 0x50a8ba, 0x6fc2cc, 0xa3e0e0, 0xf1fffa];
const STRAW = [0x9a7432, 0xb98f41, 0xd5ab54, 0xe9c571, 0xf9e2a0];

function drawPlanter(berry) {
  return (frame) => {
    const canvas = createCanvas(52, 44);
    paintBlock(canvas, { x: 2, y: 22, width: 47, top: 8, front: 9 }, WOOD);
    fillRect(canvas, { x: 4, y: 23, width: 43, height: 6 }, SOIL[1]);
    [10, 25, 40].forEach((x, index) => {
      const lean = SWAY[(frame + index) % 4] * 0.6;
      paintFoliage(
        canvas,
        [
          { x: x - 4 + lean, y: 19, radius: 5 },
          { x: x + 4 + lean, y: 19, radius: 5 },
          { x: x + lean, y: 13, radius: 6, front: 0.2, lift: 0.06 },
        ],
        { ramp: LEAF, seed: 3001 + index },
      );
      [
        [-4, 18],
        [3, 12],
        [5, 20],
        [-2, 11],
      ].forEach(([dx, y]) =>
        paintOrb(canvas, { x: Math.round(x + dx + lean), y, radius: 1 }, berry),
      );
    });
    return finish(canvas, INK, { height: 4 });
  };
}

function drawWateringCan() {
  const canvas = createCanvas(28, 28);
  paintColumn(canvas, { x: 6, y: 10, width: 11, height: 12 }, { ramp: TIN, flutes: 0 });
  [0, 1].forEach((thick) =>
    line(canvas, { x: 17, y: 18 + thick }, { x: 24, y: 9 + thick }, TIN[3 - thick]),
  );
  fillRect(canvas, { x: 22, y: 7, width: 4, height: 3 }, TIN[4]);
  [0, 1].forEach((thick) => {
    line(canvas, { x: 6 - thick, y: 11 }, { x: 3 - thick, y: 15 }, TIN[2]);
    line(canvas, { x: 3 - thick, y: 15 }, { x: 6 - thick, y: 20 }, TIN[2]);
  });
  fillRect(canvas, { x: 7, y: 8, width: 9, height: 2 }, TIN[1]);
  return finish(canvas, INK, { height: 3 });
}

function drawScarecrow(frame) {
  const canvas = createCanvas(36, 52);
  const lean = SWAY[frame];
  paintColumn(canvas, { x: 16, y: 30, width: 3, height: 17 }, { ramp: WOOD, flutes: 0 });
  fillRect(canvas, { x: 3, y: 20, width: 30, height: 3 }, WOOD[3]);
  eachPixel({ x: 8, y: 18, width: 20, height: 15 }, (x, y, column, row) => {
    const isPatch = column > 11 && column < 16 && row > 6 && row < 11;
    const plaid = column % 5 === 0 || row % 5 === 0 ? 0.2 : 0;
    canvas.set(x, y, isPatch ? BERRIES[2][2] : toneAt(BERRIES[1], 0.4 + plaid));
  });
  [4, 30].forEach((x) =>
    [0, 2, 4].forEach((drop) => line(canvas, { x, y: 21 }, { x: x - 2 + drop, y: 27 }, STRAW[3])),
  );
  fillEllipse(canvas, { x: 17 + lean, y: 12, radiusX: 6 }, (x, y, nx, ny) =>
    canvas.set(x, y, toneAt(STRAW, 0.7 - (nx + ny) * 0.2)),
  );
  [14, 19].forEach((x) => fillRect(canvas, { x: x + lean, y: 11, width: 2, height: 2 }, INK));
  fillRect(canvas, { x: 14 + lean, y: 15, width: 7, height: 1 }, SOIL[0]);
  fillRect(canvas, { x: 8 + lean, y: 7, width: 19, height: 2 }, STRAW[1]);
  fillRect(canvas, { x: 12 + lean, y: 2, width: 11, height: 5 }, STRAW[2]);
  fillRect(canvas, { x: 12 + lean, y: 5, width: 11, height: 2 }, BERRIES[0][1]);
  return finish(canvas, INK, { reach: 0.26, height: 3 });
}

function drawBarrow() {
  const canvas = createCanvas(40, 34);
  for (let row = 0; row < 11; row += 1)
    fillRect(
      canvas,
      { x: 5 + (row >> 1), y: 13 + row, width: 26 - row, height: 1 },
      toneAt(TIN, 0.8 - row * 0.06),
    );
  [0, 1].forEach((thick) =>
    line(canvas, { x: 28, y: 15 + thick }, { x: 37, y: 12 + thick }, WOOD[3 - thick]),
  );
  fillEllipse(canvas, { x: 9, y: 26, radiusX: 3 }, (x, y, nx, ny) =>
    canvas.set(x, y, Math.hypot(nx, ny) > 0.5 ? INK : TIN[3]),
  );
  fillRect(canvas, { x: 26, y: 24, width: 2, height: 5 }, WOOD[2]);
  [
    [10, 11, 0],
    [16, 9, 2],
    [22, 11, 3],
    [27, 12, 1],
  ].forEach(([x, y, berry]) => paintOrb(canvas, { x, y, radius: 3 }, BERRIES[berry]));
  return finish(canvas, INK, { height: 3 });
}

const PLOT = { width: 240, height: 80 };

function drawPlots() {
  const canvas = createCanvas(PLOT.width, PLOT.height);
  [48, 120, 192].forEach((middle) =>
    eachPixel({ x: middle - 28, y: 9, width: 56, height: 62 }, (x, y, column, row) => {
      const corner = Math.hypot(
        Math.max(0, Math.abs(column - 27.5) - 20),
        Math.max(0, Math.abs(row - 30.5) - 23),
      );
      if (corner > 8) return;
      if (corner > 5.6)
        return canvas.set(x, y, corner > 7.2 ? SOIL[0] : BRICKS[(column + row) % 9 < 1 ? 0 : 3]);
      const furrow = Math.sin(row * 0.78) * 0.24;
      canvas.set(x, y, toneAt(SOIL, 0.45 + furrow + (hash(x, y, 3011) - 0.5) * 0.2));
    }),
  );
  return canvas;
}

function drawTools() {
  const canvas = createCanvas(28, 40);
  paintColumn(canvas, { x: 6, y: 24, width: 15, height: 11 }, { ramp: WOOD, flutes: 4 });
  fillRect(canvas, { x: 6, y: 27, width: 15, height: 1 }, TIN[3]);
  [
    [9, 4],
    [14, 2],
    [18, 6],
  ].forEach(([x, y], index) => {
    line(canvas, { x, y }, { x: x + (index - 1), y: 24 }, WOOD[4]);
    fillRect(canvas, { x: x - 1, y, width: index === 1 ? 5 : 3, height: 5 }, TIN[3]);
  });
  return finish(canvas, INK, { height: 3 });
}

function drawVine(frame) {
  const canvas = createCanvas(32, 26);
  paintFoliage(
    canvas,
    [4, 11, 18, 26].map((x, index) => ({
      x: x + SWAY[(frame + index) % 4] * 0.5,
      y: 5 + (index % 2) * 5,
      radius: 6,
      front: index * 0.05,
    })),
    { ramp: LEAF, seed: 3012 },
  );
  [6, 14, 22].forEach((x, index) =>
    paintOrb(canvas, { x, y: 11 + index * 2, radius: 2 }, BERRIES[index]),
  );
  return outline(canvas, INK);
}

export function drawOrchard() {
  const planters = ['red', 'blue', 'gold', 'plum'].map((name, index) => [
    `${name}Planter`,
    tall(3, 1, framesOf(4, drawPlanter(BERRIES[index])), { frameMs: 440 }),
  ]);
  return composeBiome({
    id: 'orchard',
    edges: 'straight',
    floor: drawSoil({
      ramp: GRASS,
      seed: 3021,
      contrast: 0.5,
      details: [{ count: 10, shapes: TUFTS, colors: { h: GRASS[4], m: GRASS[3], d: GRASS[0] } }],
    }),
    path: drawSlabs({
      ramp: BRICKS,
      joint: MORTAR,
      seed: 3022,
      width: 16,
      height: 8,
      shift: 8,
      wear: 0.26,
    }),
    wall: drawWallTile(FRAME),
    passage: [INK, LEAF[0], LEAF[1], SOIL[0]],
    gate: { ramp: FRAME, band: [BERRIES[0][1], BERRIES[0][2], BERRIES[2][2]], ink: INK },
    breakable: drawPot(),
    frame: drawMasonryFrame({
      ramp: GLASS,
      cap: FRAME,
      joint: FRAME[1],
      ink: INK,
      trim: FRAME[4],
      post: FRAME,
      seed: 3023,
      brick: { width: 24, height: 15 },
      decorate: (canvas) => {
        for (let x = 0; x < canvas.width; x += 1) {
          if (x % 24 === 0) fillRect(canvas, { x, y: 16, width: 2, height: 14 }, FRAME[3]);
          if (x % 24 > 5 && x % 24 < 9)
            for (let row = 0; row < 9; row += 1) canvas.set(x + 6 - row, 19 + row, GLASS[4]);
        }
      },
    }),
    hazard: {
      frameMs: 230,
      bank: 5,
      frames: framesOf(LIQUID_FRAMES, (frame) => drawWaves(frame, { ramp: LAKE, seed: 3024 })),
    },
    props: {
      ...Object.fromEntries(planters),
      wateringCan: tall(1, 1, drawWateringCan()),
      scarecrow: tall(1, 1, framesOf(4, drawScarecrow), { frameMs: 420 }),
      barrow: tall(2, 1, drawBarrow()),
      tools: tall(1, 1, drawTools()),
      pond: tall(
        4,
        3,
        framesOf(LIQUID_FRAMES, (frame) =>
          drawPool(frame, {
            size: { width: 66, height: 50 },
            stone: BRICKS,
            ink: INK,
            liquid: waterAt(LAKE),
          }),
        ),
        { frameMs: 230 },
      ),
      orangeTree: tall(
        1,
        1,
        framesOf(4, (frame) =>
          drawTree(frame, {
            crown: LEAF,
            bark: WOOD,
            ink: INK,
            seed: 3025,
            fruit: [0xe0762a, 0xffb75c],
          }),
        ),
        { frameMs: 460 },
      ),
      plots: flat(15, 5, drawPlots()),
      flowers: flat(
        1,
        1,
        framesOf(2, (frame) =>
          drawBlossoms(frame, {
            petals: [0xffffff, BERRIES[0][2], BERRIES[2][2], BERRIES[3][2]],
            heart: 0xffd65c,
            stem: LEAF,
            seed: 3026,
          }),
        ),
        { frameMs: 700 },
      ),
      blades: flat(
        1,
        1,
        framesOf(4, (frame) => drawBlades(frame, { colors: LEAF.slice(2, 5), seed: 3027 })),
        { frameMs: 380 },
      ),
      vine: onWall(2, 1, framesOf(4, drawVine), { frameMs: 460, drop: 8 }),
    },
  });
}

function drawPot() {
  const canvas = createCanvas(16, 16);
  paintColumn(canvas, { x: 4, y: 7, width: 8, height: 8 }, { ramp: BRICKS, flutes: 0 });
  fillRect(canvas, { x: 3, y: 6, width: 10, height: 2 }, BRICKS[4]);
  paintFoliage(canvas, [{ x: 8, y: 4, radius: 4 }], { ramp: LEAF, seed: 3028 });
  outline(canvas, INK);
  return castShadow(canvas, INK, { lift: 1, reach: 0.4, height: 1 });
}
