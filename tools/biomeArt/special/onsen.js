import {
  createCanvas,
  fillEllipse,
  fillRect,
  outline,
  paste,
} from '../../capsuleArt/pixelCanvas.js';
import { drawRows, eachPixel, hash } from '../brush.js';
import { composeBiome, flat, framesOf, onWall, tall } from '../kit/biome.js';
import {
  drawPool,
  drawPost,
  drawSteam,
  drawWallTile,
  finish,
  paintBlock,
  waterAt,
} from '../kit/decor.js';
import { drawTree } from '../kit/flora.js';
import { drawMasonryFrame } from '../kit/frames.js';
import { drawFlagstones, drawSlabs } from '../kit/ground.js';
import { LIQUID_FRAMES, drawWaves } from '../kit/liquid.js';
import { castShadow, drawBoulder } from '../kit/rock.js';
import { drawUrn, paintColumn } from '../kit/stone.js';

const INK = 0x1c1820;
const DECK = [0x6b432f, 0x835640, 0x9b6a4e, 0xb2805f, 0xcc9d7a];
const SEAM = 0x4b2d24;
const STEP = [0x4e525c, 0x646974, 0x7c828c, 0x979ca3, 0xb9bcbf];
const SPRING = [0x2a7f8c, 0x3d9da2, 0x5cbcb8, 0x8fdbd0, 0xe2fbf2];
const BAMBOO = [0x4a5b2c, 0x6d8038, 0x93a548, 0xb9c566, 0xdde193];
const PAPER = [0xa88d6b, 0xd3b98f, 0xeeddb6, 0xfbf3d8, 0xffffff];
const TIMBER = [0x2f1f20, 0x46302c, 0x60443a, 0x7f5d4c, 0xa37e66];
const ROOF = [0x1f2a3b, 0x2b3a50, 0x3a4d67, 0x4f6681, 0x7189a1];
const LAMP = [0xa9361f, 0xe35a2c, 0xff9a4d, 0xffe0a0];
const MAPLE = [0x5b1a26, 0x82232a, 0xad3530, 0xd1543a, 0xeb8050, 0xfbb27a];
const NOREN = [0x1d3a6a, 0x27508b, 0x3a6bab];

function drawBambooFence() {
  const canvas = createCanvas(34, 40);
  for (let cane = 0; cane < 6; cane += 1) {
    const top = 4 + Math.floor(hash(cane, 0, 2101) * 5);
    paintColumn(
      canvas,
      { x: 2 + cane * 5, y: top, width: 5, height: 32 - top },
      { ramp: BAMBOO, flutes: 0 },
    );
    for (let y = top + 5; y < 32; y += 9)
      fillRect(canvas, { x: 2 + cane * 5, y: y + (cane % 2) * 3, width: 5, height: 1 }, BAMBOO[0]);
  }
  [13, 26].forEach((y) => fillRect(canvas, { x: 1, y, width: 32, height: 2 }, TIMBER[2]));
  return finish(canvas, INK, { lift: 6, height: 3 });
}

function drawStoneLantern(frame) {
  const canvas = createCanvas(36, 46);
  fillRect(canvas, { x: 11, y: 36, width: 14, height: 5 }, STEP[1]);
  paintColumn(canvas, { x: 15, y: 25, width: 6, height: 12 }, { ramp: STEP, flutes: 0 });
  fillRect(canvas, { x: 11, y: 22, width: 14, height: 3 }, STEP[3]);
  fillRect(canvas, { x: 12, y: 13, width: 12, height: 9 }, STEP[2]);
  fillRect(canvas, { x: 14, y: 14, width: 8, height: 7 }, LAMP[2]);
  fillRect(canvas, { x: 16, y: 15, width: 4, height: 5 }, LAMP[3]);
  for (let row = 0; row < 6; row += 1)
    fillRect(
      canvas,
      { x: 15 - row * 1, y: 7 + row, width: 6 + row * 2, height: 1 },
      STEP[row < 2 ? 4 : 3],
    );
  fillRect(canvas, { x: 8, y: 12, width: 20, height: 1 }, STEP[1]);
  fillRect(canvas, { x: 17, y: 4, width: 2, height: 3 }, STEP[4]);
  outline(canvas, INK);
  castShadow(canvas, INK, { lift: 5, reach: 0.3, height: 3 });
  fillEllipse(canvas, { x: 18, y: 17, radiusX: 15 }, (x, y) => {
    if (canvas.alphaAt(x, y) < 255) canvas.set(x, y, LAMP[1], [26, 32, 28, 36][frame]);
  });
  return canvas;
}

function drawScreen() {
  const canvas = createCanvas(50, 46);
  [0, 1, 2].forEach((leaf) => {
    const x = 2 + leaf * 15;
    const drop = leaf % 2 ? 3 : 0;
    fillRect(canvas, { x, y: 3 + drop, width: 15, height: 34 }, TIMBER[2]);
    eachPixel({ x: x + 2, y: 5 + drop, width: 11, height: 29 }, (px, py, column, row) => {
      const isBar = column === 5 || row % 10 === 9;
      canvas.set(px, py, isBar ? TIMBER[3] : PAPER[leaf % 2 ? 2 : 3]);
    });
  });
  fillEllipse(canvas, { x: 24, y: 17, radiusX: 6 }, (x, y) => {
    if (x % 15 !== 2 && x % 15 !== 1) canvas.set(x, y, LAMP[1]);
  });
  return finish(canvas, INK, { height: 3 });
}

function drawBuckets() {
  const canvas = createCanvas(24, 32);
  [
    { x: 3, y: 15 },
    { x: 11, y: 17 },
    { x: 7, y: 5 },
  ].forEach(({ x, y }) => {
    paintColumn(canvas, { x, y: y + 2, width: 10, height: 9 }, { ramp: DECK, flutes: 3 });
    fillEllipse(canvas, { x: x + 5, y: y + 2, radiusX: 5, radiusY: 2 }, (px, py, nx, ny) =>
      canvas.set(px, py, Math.hypot(nx, ny) > 0.7 ? DECK[4] : TIMBER[1]),
    );
    fillRect(canvas, { x, y: y + 7, width: 10, height: 1 }, STEP[3]);
  });
  return finish(canvas, INK, { lift: 5, height: 3 });
}

function drawTowels() {
  const canvas = createCanvas(36, 30);
  paintBlock(canvas, { x: 2, y: 11, width: 31, top: 9, front: 5 }, TIMBER);
  [
    { x: 5, y: 7, ramp: PAPER },
    { x: 5, y: 12, ramp: MAPLE.slice(1) },
    { x: 19, y: 9, ramp: ROOF },
  ].forEach(({ x, y, ramp }) =>
    eachPixel({ x, y, width: 11, height: 5 }, (px, py, column, row) =>
      canvas.set(px, py, row === 4 ? ramp[1] : ramp[column < 2 ? 4 : 3]),
    ),
  );
  return finish(canvas, INK, { height: 3 });
}

const STEAM_MARK = [
  '.w...w...w.',
  'w...w...w..',
  '.w...w...w.',
  '..w...w...w',
  '.w...w...w.',
  '...........',
  'wwwwwwwwwww',
  '.wwwwwwwww.',
];

function drawNoren(frame) {
  const canvas = createCanvas(32, 24);
  fillRect(canvas, { x: 0, y: 1, width: 32, height: 2 }, TIMBER[4]);
  eachPixel({ x: 2, y: 3, width: 28, height: 17 }, (x, y, column, row) => {
    if (column % 9 === 8 && row > 5) return;
    const swing = row > 12 && frame === 1 ? 1 : 0;
    canvas.set(x + swing, y, NOREN[column % 9 < 2 ? 2 : row > 14 ? 0 : 1]);
  });
  drawRows(canvas, { x: 10, y: 6 }, STEAM_MARK, { w: PAPER[3] });
  return outline(canvas, INK);
}

function drawKoi(frame) {
  const canvas = createCanvas(16, 16);
  const bend = [0, 1, 0, -1][frame];
  eachPixel({ x: 3, y: 5, width: 10, height: 5 }, (x, y, column, row) => {
    const isBody = Math.abs(row - 2) < 2.4 - Math.abs(column - 6) * 0.35;
    const isTail = column < 2 && Math.abs(row - 2 - bend) < 2;
    if (isBody || isTail) canvas.set(x, y, column > 4 && column < 8 ? PAPER[4] : LAMP[1]);
  });
  return canvas;
}

function drawPlankPath() {
  return drawSlabs({
    ramp: DECK,
    joint: SEAM,
    seed: 2111,
    width: 32,
    height: 8,
    shift: 16,
    wear: 0.24,
  });
}

const STEAM_RISE = 18;

function blendWhite(canvas, { x, y }, alpha) {
  if (canvas.alphaAt(x, y) === 0) return canvas.set(x, y, 0xffffff, alpha);
  const at = canvas.offset(x, y);
  const mixed = [0, 1, 2].map((channel) => {
    const own = canvas.pixels[at + channel];
    return Math.round(own + ((255 - own) * alpha) / 255);
  });
  canvas.set(x, y, (mixed[0] << 16) | (mixed[1] << 8) | mixed[2], canvas.alphaAt(x, y));
}

function drawSpring(frame, { width, height }) {
  const pool = drawPool(frame, {
    size: { width, height },
    stone: STEP,
    ink: INK,
    liquid: waterAt(SPRING),
  });
  const canvas = createCanvas(width, height + STEAM_RISE);
  paste(canvas, pool, { y: canvas.height - pool.height });
  const puffs = Math.round(width / 7);
  const cloud = drawSteam(frame, {
    width,
    height: canvas.height - 8,
    color: 0xffffff,
    puffs,
    seed: 2117,
  });
  eachPixel({ width, height: cloud.height }, (x, y) => {
    if (cloud.alphaAt(x, y) > 0) blendWhite(canvas, { x, y }, cloud.alphaAt(x, y));
  });
  return canvas;
}

export function drawOnsen() {
  const pool = (width, height) =>
    framesOf(LIQUID_FRAMES, (frame) => drawSpring(frame, { width, height }));
  return composeBiome({
    id: 'onsen',
    edges: 'straight',
    floor: drawFlagstones({ ramp: STEP, joint: 0x3c3f49, seed: 2112, wear: 0.22 }),
    path: drawPlankPath(),
    wall: drawWallTile(ROOF),
    passage: [INK, ROOF[0], ROOF[1], TIMBER[1]],
    gate: { ramp: TIMBER, band: LAMP.slice(0, 3), ink: INK },
    breakable: drawUrn({ ramp: DECK, ink: INK, band: NOREN[1] }),
    frame: drawMasonryFrame({
      ramp: TIMBER,
      cap: ROOF,
      joint: ROOF[0],
      ink: INK,
      trim: ROOF[4],
      post: TIMBER,
      seed: 2113,
      brick: { width: 40, height: 14 },
      decorate: (canvas) => {
        for (let x = 0; x < canvas.width; x += 1) {
          if (x % 20 < 3) continue;
          fillRect(canvas, { x, y: 18, width: 1, height: 9 }, PAPER[x % 20 === 11 ? 0 : 2]);
          canvas.set(x, 22, PAPER[0]);
        }
      },
    }),
    hazard: {
      frameMs: 240,
      bank: 5,
      frames: framesOf(LIQUID_FRAMES, (frame) => drawWaves(frame, { ramp: SPRING, seed: 2114 })),
    },
    props: {
      bigSpring: tall(6, 4, pool(98, 66), { frameMs: 240 }),
      spring: tall(4, 3, pool(66, 50), { frameMs: 240 }),
      tub: tall(2, 2, pool(34, 34), { frameMs: 240 }),
      bamboo: tall(2, 1, drawBambooFence()),
      stoneLantern: tall(1, 1, framesOf(4, drawStoneLantern), { frameMs: 260 }),
      screen: tall(3, 1, drawScreen()),
      buckets: tall(1, 1, drawBuckets()),
      towels: tall(2, 1, drawTowels()),
      boulder: tall(1, 1, drawBoulder({ ramp: STEP, ink: INK, seed: 2115 })),
      maple: tall(
        1,
        1,
        framesOf(4, (frame) =>
          drawTree(frame, { crown: MAPLE, bark: TIMBER, ink: INK, seed: 2116, shape: 'wide' }),
        ),
        { frameMs: 460 },
      ),
      lampPost: tall(
        1,
        1,
        framesOf(4, (frame) => drawPost({ ramp: TIMBER, ink: INK, light: LAMP, frame })),
        { frameMs: 260 },
      ),
      steam: flat(
        4,
        2,
        framesOf(6, (frame) =>
          drawSteam(frame, { width: 64, height: 40, color: 0xffffff, puffs: 9, seed: 2117 }),
        ),
        { frameMs: 260 },
      ),
      koi: flat(1, 1, framesOf(4, drawKoi), { frameMs: 200, spansHazard: true }),
      noren: onWall(2, 1, framesOf(2, drawNoren), { frameMs: 900, drop: 6 }),
    },
  });
}
