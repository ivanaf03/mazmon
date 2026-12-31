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
import { paintGlow } from './kit/fire.js';
import { SWAY, drawBlades } from './kit/flora.js';
import { drawMasonryFrame } from './kit/frames.js';
import { BLOCK, CRACKS, TUFTS, drawSlabs, scatter } from './kit/ground.js';
import { drawJoined } from './kit/joined.js';
import { LIQUID_FRAMES, drawWaves } from './kit/liquid.js';
import { castShadow } from './kit/rock.js';
import { drawPillar, drawRuneRing, drawUrn, paintOrb } from './kit/stone.js';

const INK = 0x2b2440;
const SLAB = [0xa89db0, 0xb7adbd, 0xc6bdc9, 0xd6ced6, 0xebe5e8];
const JOINT = 0x857a92;
const MOSAIC = [0x6d4d94, 0x8a67b2, 0xa886cc, 0xe9d9f4, 0xd69a4a];
const BRICK = [0x7c7090, 0x978aa8, 0xb2a6be, 0xccc2d2, 0xe8e0e8];
const CAP = [0x6a5f80, 0x83779a, 0x9d91b0, 0xb8adc6, 0xd9d0e0];
const MIND = [0x5b2a86, 0x8a3fc0, 0xc062e8, 0xf09cf6, 0xffe6ff];
const POOL = [0x3a4f9e, 0x4b68b8, 0x6186cf, 0x86abe2, 0xbfdcf4, 0xf4fbff];
const VINE = [0x3f6a4c, 0x5d8c56, 0x88b468];
const GOLD = [0x8a6320, 0xc9972f, 0xf6d468];

function drawMosaic() {
  const canvas = createCanvas(BLOCK, BLOCK);
  eachPixel({ width: BLOCK, height: BLOCK }, (x, y) => {
    const dx = (x % 32) - 15.5;
    const dy = (y % 32) - 15.5;
    const reach = Math.hypot(dx, dy);
    const grout = x % 4 === 3 || y % 4 === 3;
    const own = (hash(x >> 2, y >> 2, 1601) - 0.5) * 0.3;
    let color = toneAt(MOSAIC.slice(0, 3), 0.5 + own);
    if (Math.abs(reach - 11) < 2) color = MOSAIC[3];
    if (reach < 4) color = MOSAIC[4];
    if (Math.abs(dx) > 14 && Math.abs(dy) > 14) color = MOSAIC[4];
    canvas.set(x, y, grout ? MOSAIC[0] : color);
  });
  return canvas;
}

function drawMindOrb(frame) {
  const canvas = createCanvas(36, 56);
  shadeRect(
    canvas,
    { x: 8, y: 36, width: 20, height: 14 },
    { light: BRICK[4], mid: BRICK[2], dark: BRICK[0] },
  );
  shadeRect(
    canvas,
    { x: 5, y: 33, width: 26, height: 5 },
    { light: BRICK[4], mid: BRICK[3], dark: BRICK[1] },
  );
  fillRect(canvas, { x: 16, y: 41, width: 4, height: 5 }, MIND[2 + (frame % 2)]);
  outline(canvas, INK);
  castShadow(canvas, INK, { lift: 5, reach: 0.44, height: 4 });
  const y = Math.round(16 + SWAY[frame] * 1.5);
  const orb = createCanvas(36, 56);
  paintOrb(orb, { x: 18, y, radius: 8 }, MIND);
  outline(orb, INK);
  eachPixel({ width: 36, height: 56 }, (px, py) => {
    if (orb.alphaAt(px, py) === 0) return;
    const [red, green, blue] = orb.pixels.subarray(orb.offset(px, py));
    canvas.set(px, py, (red << 16) | (green << 8) | blue);
  });
  for (let mote = 0; mote < 3; mote += 1) {
    const angle = (frame / 4 + mote / 3) * Math.PI * 2;
    canvas.set(18 + Math.cos(angle) * 13, y + Math.sin(angle) * 4, MIND[4]);
    canvas.set(19 + Math.cos(angle) * 13, y + Math.sin(angle) * 4, MIND[3]);
  }
  paintGlow(canvas, { x: 18, y, radius: 15 }, { color: MIND[2], frame });
  return canvas;
}

const EYE = ['..kkkkk..', '.kwwpwwk.', 'kwwpPpwwk', '.kwwpwwk.', '..kkkkk..'];

function drawObelisk(frame) {
  const canvas = createCanvas(30, 64);
  eachPixel({ x: 0, y: 4, width: 30, height: 48 }, (x, y, column, row) => {
    const half = row < 8 ? row * 0.75 : 6 + (row - 8) * 0.07;
    const dx = x - 14.5;
    if (Math.abs(dx) > half) return;
    const seam = row % 13 === 12 ? -0.2 : 0;
    canvas.set(
      x,
      y,
      toneAt(BRICK, (dx < 0 ? 0.72 : 0.42) + seam + (hash(x, y >> 1, 1611) - 0.5) * 0.1),
    );
  });
  shadeRect(
    canvas,
    { x: 3, y: 51, width: 24, height: 8 },
    { light: BRICK[4], mid: BRICK[2], dark: BRICK[0] },
  );
  const lit = MIND[frame % 4 === 2 ? 4 : 3];
  drawRows(canvas, { x: 10, y: 20 }, EYE, { k: MIND[0], w: BRICK[4], p: MIND[2], P: lit });
  [32, 38, 44].forEach((y, index) =>
    fillRect(
      canvas,
      { x: 12 + (index % 2) * 2, y, width: 4, height: 2 },
      index === frame % 3 ? lit : MIND[1],
    ),
  );
  outline(canvas, INK);
  return castShadow(canvas, INK, { lift: 4, reach: 0.46, height: 3 });
}

function drawFloatingStones(frame) {
  const canvas = createCanvas(40, 44);
  const stones = [
    { x: 6, y: 20, width: 11, height: 8 },
    { x: 20, y: 10, width: 14, height: 10 },
    { x: 24, y: 26, width: 9, height: 7 },
  ];
  stones.forEach((stone, index) => {
    const lift = Math.round(SWAY[(frame + index) % 4] * 1.4);
    shadeRect(
      canvas,
      { ...stone, y: stone.y + lift },
      { light: BRICK[4], mid: BRICK[3], dark: BRICK[1] },
    );
    fillRect(canvas, { x: stone.x + 3, y: stone.y + lift + 3, width: 3, height: 2 }, MIND[2]);
  });
  outline(canvas, INK);
  fillEllipse(canvas, { x: 20, y: 39, radiusX: 15, radiusY: 3 }, (x, y) => {
    if (canvas.alphaAt(x, y) === 0) canvas.set(x, y, INK, 85);
  });
  paintGlow(canvas, { x: 20, y: 22, radius: 16 }, { color: MIND[3], frame, alpha: 12 });
  return canvas;
}

function drawFallenColumn() {
  const canvas = createCanvas(54, 30);
  eachPixel({ x: 4, y: 6, width: 44, height: 17 }, (x, y, column, row) => {
    const seam = column % 15 === 14 ? -0.3 : 0;
    const flute = row % 4 === 3 ? -0.14 : 0;
    canvas.set(x, y, toneAt(BRICK, 0.84 - row * 0.034 + seam + flute));
  });
  fillEllipse(canvas, { x: 48, y: 14, radiusX: 4, radiusY: 8 }, (x, y) =>
    canvas.set(x, y, BRICK[4]),
  );
  fillEllipse(canvas, { x: 48, y: 14, radiusX: 2, radiusY: 5 }, (x, y) =>
    canvas.set(x, y, BRICK[2]),
  );
  [
    [12, 6],
    [13, 7],
    [25, 5],
    [26, 7],
    [27, 6],
  ].forEach(([x, y]) => fillRect(canvas, { x, y, width: 3, height: 2 }, VINE[(x + y) % 3]));
  outline(canvas, INK);
  return castShadow(canvas, INK, { lift: 4, reach: 0.47, height: 3 });
}

function drawIvy(frame) {
  const canvas = createCanvas(32, 24);
  for (let strand = 0; strand < 8; strand += 1) {
    const x = 2 + strand * 4;
    const long = 8 + Math.floor(hash(strand, 0, 1621) * 14);
    for (let y = 0; y < long; y += 1) {
      const px = x + Math.round(SWAY[(frame + strand) % 4] * (y / long) ** 2);
      canvas.set(px, y, VINE[0]);
      if (y % 3 === strand % 3)
        fillRect(canvas, { x: px + (y % 2 ? 1 : -2), y, width: 2, height: 2 }, VINE[1 + (y % 2)]);
    }
  }
  return canvas;
}

function drawEyeRelief(frame) {
  const canvas = createCanvas(20, 14);
  fillEllipse(canvas, { x: 10, y: 7, radiusX: 9, radiusY: 6 }, (x, y) =>
    canvas.set(x, y, BRICK[1]),
  );
  fillEllipse(canvas, { x: 10, y: 7, radiusX: 7, radiusY: 4 }, (x, y) =>
    canvas.set(x, y, BRICK[4]),
  );
  const gaze = [0, 1, 0, -1][frame];
  fillEllipse(canvas, { x: 10 + gaze, y: 7, radiusX: 3 }, (x, y) => canvas.set(x, y, MIND[2]));
  fillEllipse(canvas, { x: 10 + gaze, y: 7, radiusX: 1 }, (x, y) => canvas.set(x, y, INK));
  return outline(canvas, INK);
}

function drawBridge() {
  const canvas = createCanvas(48, 56);
  eachPixel({ x: 1, y: 1, width: 46, height: 49 }, (x, y, column, row) => {
    const seam = row % 16 === 15 || column % 23 === 22;
    const inlay = Math.abs((column % 23) - 11) + Math.abs((row % 16) - 7) === 5;
    canvas.set(
      x,
      y,
      seam ? JOINT : inlay ? MOSAIC[2] : toneAt(SLAB, 0.66 + (hash(x, y, 1631) - 0.5) * 0.1),
    );
  });
  fillRect(canvas, { x: 1, y: 50, width: 46, height: 5 }, BRICK[0]);
  line(canvas, { x: 1, y: 1 }, { x: 46, y: 1 }, SLAB[4]);
  return outline(canvas, INK);
}

const LOW_WALL = {
  rise: 11,
  ink: INK,
  lit: BRICK[4],
  lip: BRICK[1],
  top: (x, y) => (hash(x >> 1, y >> 1, 1641) > 0.9 ? VINE[2] : BRICK[3]),
  face: (x, row) =>
    row % 5 === 4 || (x + (row > 4 ? 4 : 0)) % 8 === 0 ? BRICK[0] : BRICK[row > 7 ? 1 : 2],
};

export function drawRuins() {
  const floor = drawSlabs({
    ramp: SLAB,
    joint: JOINT,
    seed: 1651,
    width: 32,
    height: 16,
    shift: 16,
  });
  scatter(floor, {
    count: 7,
    shapes: TUFTS,
    colors: { h: VINE[2], m: VINE[1], d: VINE[0] },
    seed: 1652,
  });
  scatter(floor, { count: 5, shapes: CRACKS, colors: { d: JOINT }, seed: 1653 });
  const wall = createCanvas(16, 16);
  shadeRect(
    wall,
    { x: 0, y: 0, width: 16, height: 16 },
    { light: CAP[4], mid: CAP[2], dark: CAP[0] },
  );
  return composeBiome({
    id: 'ruins',
    edges: 'straight',
    floor,
    path: drawMosaic(),
    wall,
    passage: [INK, CAP[0], CAP[1], MOSAIC[0]],
    gate: { ramp: BRICK, band: GOLD, ink: INK },
    breakable: drawUrn({ ramp: MIND, ink: INK, band: GOLD[2] }),
    frame: drawMasonryFrame({
      ramp: BRICK,
      cap: CAP,
      joint: BRICK[0],
      ink: INK,
      trim: CAP[4],
      post: BRICK,
      seed: 1654,
      brick: { width: 24, height: 8 },
    }),
    hazard: {
      frameMs: 200,
      bank: 5,
      foam: POOL[5],
      frames: framesOf(LIQUID_FRAMES, (frame) => drawWaves(frame, { ramp: POOL, seed: 62 })),
    },
    props: {
      mindOrb: tall(2, 1, framesOf(4, drawMindOrb), { frameMs: 240 }),
      obelisk: tall(1, 1, framesOf(4, drawObelisk), { frameMs: 360 }),
      floatingStones: tall(2, 1, framesOf(4, drawFloatingStones), { frameMs: 320 }),
      pillar: tall(1, 1, drawPillar({ ramp: BRICK, ink: INK, moss: VINE, seed: 6 })),
      brokenPillar: tall(
        1,
        1,
        drawPillar({ ramp: BRICK, ink: INK, broken: true, moss: VINE, seed: 7 }),
      ),
      fallenColumn: tall(3, 1, drawFallenColumn()),
      lowWall: tall(1, 1, drawJoined(LOW_WALL), { joins: [] }),
      runeRing: flat(
        3,
        3,
        framesOf(4, (frame) => drawRuneRing(frame, { stone: BRICK, glow: MIND.slice(1) })),
        {
          frameMs: 300,
        },
      ),
      tallGrass: flat(
        1,
        1,
        framesOf(4, (frame) => drawBlades(frame, { colors: VINE, seed: 1661 })),
        {
          frameMs: 380,
        },
      ),
      bridge: flat(3, 3, drawBridge(), { spansHazard: true, drop: 5 }),
      ivy: onWall(2, 1, framesOf(4, drawIvy), { frameMs: 420, drop: 8 }),
      eye: onWall(1, 1, framesOf(4, drawEyeRelief), { frameMs: 800, drop: 0 }),
    },
  });
}
