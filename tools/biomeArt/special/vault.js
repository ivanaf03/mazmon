import { createCanvas, fillEllipse, fillRect, outline } from '../../capsuleArt/pixelCanvas.js';
import { drawRows, eachPixel, hash, toneAt } from '../brush.js';
import { composeBiome, flat, framesOf, onWall, tall } from '../kit/biome.js';
import { drawBanner, drawRug, drawWallTile, finish, paintBlock } from '../kit/decor.js';
import { FLAME_FRAMES, drawBrazier, drawWallTorch } from '../kit/fire.js';
import { drawMasonryFrame } from '../kit/frames.js';
import { drawSlabs } from '../kit/ground.js';
import { LIQUID_FRAMES, drawChasm } from '../kit/liquid.js';
import { drawPillar, drawUrn, paintColumn, paintOrb } from '../kit/stone.js';

const INK = 0x120f1e;
const MARBLE = [0x232a4d, 0x2c3560, 0x374274, 0x455188, 0x6473a9];
const VEIN = 0x191e3a;
const CARPET = [0x5b1529, 0x751c33, 0x90263f, 0xac3a4f, 0xcb5c68];
const GOLD = [0x7c4a16, 0xb27420, 0xe0a530, 0xf8d25c, 0xfff3b4];
const BRICK = [0x1d2140, 0x283058, 0x364070, 0x4a568b, 0x6e7bac];
const CAP = [0x171a33, 0x20254a, 0x2c3260, 0x3b4377, 0x5a649b];
const WOOD = [0x3a1d17, 0x572c1f, 0x75402b, 0x965a3a, 0xbb7f52];
const RUBY = [0x6e1230, 0xb0203f, 0xe9475a, 0xff9a95];
const EMERALD = [0x0d5a46, 0x178a5f, 0x3cc681, 0xa9f5c0];
const SAPPHIRE = [0x173a92, 0x2664cf, 0x57a0f5, 0xc2e8ff];
const PIT = [0x07060e, 0x0c0b18, 0x141226, 0x1e1b38];

function sparkle(canvas, { x, y }, color) {
  fillRect(canvas, { x: x - 1, y, width: 3, height: 1 }, color);
  fillRect(canvas, { x, y: y - 1, width: 1, height: 3 }, color);
}

function paintCoins(canvas, { x, y, half, rise }, seed) {
  for (let row = 0; row < rise; row += 1) {
    const reach = half * Math.sqrt((row + 1) / rise);
    for (let dx = -reach; dx <= reach; dx += 1) {
      const coin = hash((dx + 40 + (row % 2) * 2) >> 2, row >> 1, seed);
      const edge = row % 2 === 1 ? -0.22 : 0.1;
      canvas.set(
        x + dx,
        y - rise + row,
        toneAt(GOLD, 0.45 + coin * 0.4 + edge - (dx / half) * 0.15),
      );
    }
  }
}

function drawHoard(frame) {
  const canvas = createCanvas(54, 44);
  paintCoins(canvas, { x: 26, y: 38, half: 23, rise: 24 }, 2201);
  [
    [14, 31, RUBY],
    [36, 28, EMERALD],
    [25, 22, SAPPHIRE],
  ].forEach(([x, y, ramp]) => paintOrb(canvas, { x, y, radius: 3 }, ramp));
  fillRect(canvas, { x: 31, y: 9, width: 8, height: 7 }, GOLD[3]);
  fillRect(canvas, { x: 33, y: 16, width: 4, height: 4 }, GOLD[1]);
  fillRect(canvas, { x: 31, y: 9, width: 2, height: 7 }, GOLD[4]);
  finish(canvas, INK, { height: 4 });
  sparkle(
    canvas,
    [
      { x: 17, y: 22 },
      { x: 34, y: 11 },
      { x: 40, y: 32 },
      { x: 24, y: 29 },
    ][frame],
    0xffffff,
  );
  return canvas;
}

function drawChest(frame) {
  const canvas = createCanvas(38, 40);
  paintBlock(canvas, { x: 3, y: 20, width: 31, top: 2, front: 14 }, WOOD);
  fillEllipse(canvas, { x: 18, y: 11, radiusX: 15, radiusY: 8 }, (x, y, nx, ny) => {
    if (y < 14) canvas.set(x, y, toneAt(WOOD, 0.55 - ny * 0.4 - nx * 0.1));
  });
  fillRect(canvas, { x: 4, y: 14, width: 29, height: 7 }, INK);
  paintCoins(canvas, { x: 18, y: 22, half: 13, rise: 7 }, 2202);
  [3, 17, 31].forEach((x) => {
    fillRect(canvas, { x, y: 22, width: 3, height: 14 }, GOLD[2]);
    fillRect(canvas, { x, y: 22, width: 1, height: 14 }, GOLD[4]);
  });
  fillRect(canvas, { x: 15, y: 24, width: 7, height: 6 }, GOLD[3]);
  fillRect(canvas, { x: 18, y: 26, width: 1, height: 3 }, INK);
  finish(canvas, INK, { height: 3 });
  sparkle(
    canvas,
    [
      { x: 12, y: 17 },
      { x: 24, y: 16 },
    ][frame],
    0xffffff,
  );
  return canvas;
}

function drawJewelCase(ramp) {
  return (frame) => {
    const canvas = createCanvas(24, 44);
    paintBlock(canvas, { x: 3, y: 26, width: 17, top: 5, front: 9 }, MARBLE);
    fillRect(canvas, { x: 3, y: 33, width: 17, height: 1 }, GOLD[2]);
    for (let row = 0; row < 11; row += 1) {
      const half = row < 4 ? 3 + row : 6 - (row - 4) * 0.9;
      for (let dx = -half; dx <= half; dx += 1) {
        const facet = (Math.round(dx + 20) + (row < 4 ? 1 : 0)) % 4 === 0 ? 0.25 : 0;
        canvas.set(11 + dx, 12 + row, toneAt(ramp, 0.55 - dx * 0.06 + facet));
      }
    }
    eachPixel({ x: 3, y: 6, width: 17, height: 21 }, (x, y, column, row) => {
      const isEdge = column === 0 || column === 16 || row === 0;
      if (canvas.alphaAt(x, y) === 0) canvas.set(x, y, SAPPHIRE[3], isEdge ? 190 : 38);
    });
    finish(canvas, INK, { height: 3 });
    if (frame) sparkle(canvas, { x: 8, y: 13 }, 0xffffff);
    return canvas;
  };
}

const CROWN = ['g...g...g', 'gg.ggg.gg', 'ggggggggg', 'grggbggrg', 'ggggggggg'];

function crownMotif(width) {
  return (dx, dy) => {
    const row = CROWN[Math.floor(dy / 3) + 2];
    const cell = row?.[Math.floor(dx / 3) + 4];
    if (cell === 'g') return GOLD[2];
    if (cell === 'r' || cell === 'b') return GOLD[4];
    return Math.abs(Math.abs(dx) - width / 2 + 12) < 1 ? GOLD[0] : undefined;
  };
}

const DIAL = 40;

function drawVaultDoor(frame) {
  const canvas = createCanvas(48, 30);
  fillEllipse(canvas, { x: 23, y: 14, radiusX: 14 }, (x, y, nx, ny) => {
    const reach = Math.hypot(nx, ny);
    const angle = Math.atan2(ny, nx) + (frame * Math.PI) / DIAL;
    const isBolt = reach > 0.72 && reach < 0.92 && Math.abs(Math.sin(angle * 4)) > 0.95;
    const isSpoke = reach < 0.5 && (Math.abs(Math.sin(angle * 1.5)) < 0.2 || reach > 0.4);
    canvas.set(
      x,
      y,
      isBolt || isSpoke ? GOLD[4] : toneAt(reach > 0.66 ? GOLD : BRICK, 0.55 - (nx + ny) * 0.25),
    );
  });
  return outline(canvas, INK);
}

function drawIngots() {
  const canvas = createCanvas(36, 34);
  const bar = (x, y) => paintBlock(canvas, { x, y, width: 11, top: 3, front: 5 }, GOLD);
  [2, 12, 22].forEach((x) => bar(x, 20));
  [7, 17].forEach((x) => bar(x, 13));
  bar(12, 6);
  return finish(canvas, INK, { lift: 5, height: 3 });
}

function drawCoinsOnFloor(frame) {
  const canvas = createCanvas(16, 16);
  [
    [3, 5],
    [9, 3],
    [11, 10],
    [5, 11],
  ].forEach(([x, y], index) => {
    fillEllipse(canvas, { x, y, radiusX: 2, radiusY: 1 }, (px, py, nx) =>
      canvas.set(px, py, GOLD[nx < 0 ? 4 : 2]),
    );
    if (index === frame) canvas.set(x, y - 1, 0xffffff);
  });
  return canvas;
}

function drawKnight() {
  const canvas = createCanvas(28, 54);
  paintBlock(canvas, { x: 4, y: 41, width: 19, top: 3, front: 7 }, MARBLE);
  [8, 15].forEach((x) =>
    paintColumn(canvas, { x, y: 30, width: 5, height: 13 }, { ramp: GOLD, flutes: 0 }),
  );
  paintColumn(canvas, { x: 7, y: 16, width: 14, height: 15 }, { ramp: GOLD, flutes: 5 });
  fillEllipse(canvas, { x: 13, y: 10, radiusX: 5 }, (x, y, nx, ny) =>
    canvas.set(x, y, toneAt(GOLD, 0.6 - (nx + ny) * 0.25)),
  );
  fillRect(canvas, { x: 10, y: 10, width: 7, height: 2 }, INK);
  drawRows(canvas, { x: 12, y: 1 }, ['.r.', 'rr.', 'rrr', '.r.'], { r: RUBY[2] });
  fillRect(canvas, { x: 23, y: 6, width: 2, height: 38 }, BRICK[4]);
  fillRect(canvas, { x: 22, y: 4, width: 4, height: 7 }, 0xdfe6f5);
  return finish(canvas, INK, { height: 3 });
}

export function drawVault() {
  return composeBiome({
    id: 'vault',
    edges: 'straight',
    floor: drawSlabs({ ramp: MARBLE, joint: VEIN, seed: 2211, width: 32, height: 32, wear: 0.22 }),
    path: drawSlabs({
      ramp: CARPET,
      joint: CARPET[0],
      seed: 2212,
      width: 64,
      height: 64,
      wear: 0.16,
    }),
    wall: drawWallTile(CAP),
    passage: [INK, CAP[0], CAP[1], CARPET[0]],
    gate: { ramp: GOLD, band: [RUBY[0], RUBY[1], RUBY[2]], ink: INK },
    breakable: drawUrn({ ramp: GOLD, ink: INK, band: RUBY[1] }),
    frame: drawMasonryFrame({
      ramp: BRICK,
      cap: CAP,
      joint: BRICK[0],
      ink: INK,
      trim: GOLD[2],
      post: GOLD,
      seed: 2213,
      brick: { width: 20, height: 7 },
    }),
    hazard: {
      frameMs: 240,
      bank: 9,
      frames: framesOf(LIQUID_FRAMES, (frame) =>
        drawChasm(frame, { ramp: PIT, mist: 0x2c2650, glow: [GOLD[1], GOLD[4]] }),
      ),
    },
    props: {
      hoard: tall(3, 2, framesOf(4, drawHoard), { frameMs: 360 }),
      chest: tall(2, 1, framesOf(2, drawChest), { frameMs: 700 }),
      ingots: tall(2, 1, drawIngots()),
      ruby: tall(1, 1, framesOf(2, drawJewelCase(RUBY)), { frameMs: 800 }),
      emerald: tall(1, 1, framesOf(2, drawJewelCase(EMERALD)), { frameMs: 900 }),
      sapphire: tall(1, 1, framesOf(2, drawJewelCase(SAPPHIRE)), { frameMs: 1000 }),
      knight: tall(1, 1, drawKnight()),
      pillar: tall(1, 1, drawPillar({ ramp: MARBLE, ink: INK, seed: 2 })),
      brazier: tall(
        1,
        1,
        framesOf(FLAME_FRAMES, (frame) => drawBrazier(frame, { metal: GOLD, ink: INK })),
        { frameMs: 130 },
      ),
      carpet: flat(
        13,
        5,
        drawRug({
          width: 208,
          height: 80,
          field: CARPET,
          trim: [GOLD[1], GOLD[3]],
          ink: INK,
          motif: crownMotif(208),
        }),
      ),
      coins: flat(1, 1, framesOf(4, drawCoinsOnFloor), { frameMs: 420 }),
      vaultDoor: onWall(3, 1, framesOf(4, drawVaultDoor), { frameMs: 400, drop: 6 }),
      banner: onWall(1, 1, drawBanner({ cloth: CARPET, trim: GOLD[2], ink: INK, rod: GOLD[3] }), {
        drop: 10,
      }),
      torch: onWall(
        1,
        1,
        framesOf(FLAME_FRAMES, (frame) => drawWallTorch(frame, { metal: GOLD, ink: INK })),
        { frameMs: 130, drop: 8 },
      ),
    },
  });
}
