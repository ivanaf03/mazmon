import {
  createCanvas,
  fillEllipse,
  fillRect,
  line,
  outline,
  shadeRect,
} from '../capsuleArt/pixelCanvas.js';
import { eachPixel, hash, softNoise, toneAt } from './brush.js';
import { composeBiome, flat, framesOf, onWall, tall } from './kit/biome.js';
import { FLAME_FRAMES, paintFlame, paintGlow } from './kit/fire.js';
import { drawMasonryFrame } from './kit/frames.js';
import { BLOCK } from './kit/ground.js';
import { drawJoined } from './kit/joined.js';
import { LIQUID_FRAMES, drawMagma } from './kit/liquid.js';
import { castShadow } from './kit/rock.js';
import { paintColumn } from './kit/stone.js';

const INK = 0x15161c;
const PLATE = [0x5a5f68, 0x676d76, 0x757b84, 0x858b93, 0x9ea4ab];
const GRATE = [0x32363e, 0x434851, 0x575d67, 0x747b85, 0x9aa1aa];
const STEEL = [0x262a32, 0x3f4550, 0x606773, 0x8c949f, 0xbcc3ca, 0xecf0f2];
const RUST = [0x4a2318, 0x73361f, 0xa04f2a, 0xc9733b, 0xe7a263];
const BRASS = [0x6b4a18, 0xa3762a, 0xd6a642, 0xf5d57a, 0xfff4c4];
const BRICK = [0x3d2a28, 0x573a34, 0x744c42, 0x936454, 0xb7846d];
const CAP = [0x2a2d35, 0x393d47, 0x4b505b, 0x626873, 0x868d98];
const MELT = [0x7a2a10, 0xb54414, 0xe86b1a, 0xffa02c, 0xffd45e, 0xfffad0];
const TURN = Math.PI * 2;
const TREAD = 8;

function drawPlates() {
  const canvas = createCanvas(BLOCK, BLOCK);
  eachPixel({ width: BLOCK, height: BLOCK }, (x, y) => {
    const dx = x % 32;
    const dy = y % 32;
    const grime = softNoise(x, y, { cell: 8, period: BLOCK, seed: 2001 }) - 0.5;
    const brushed = hash(x >> 2, y, 2002) - 0.5;
    const isRivet =
      [4, 27].some((at) => Math.abs(dx - at) < 1) && [4, 27].some((at) => Math.abs(dy - at) < 1);
    const rusty = grime > 0.38 && hash(x, y, 2003) > 0.72;
    if (dx === 31 || dy === 31) canvas.set(x, y, STEEL[1]);
    else if (dx === 0 || dy === 0) canvas.set(x, y, PLATE[4]);
    else if (isRivet) canvas.set(x, y, dx % 2 ? STEEL[4] : STEEL[2]);
    else
      canvas.set(
        x,
        y,
        rusty ? RUST[3] : toneAt(PLATE.slice(0, 4), 0.5 + grime * 0.5 + brushed * 0.14),
      );
  });
  return canvas;
}

function drawGrating() {
  const canvas = createCanvas(BLOCK, BLOCK);
  eachPixel({ width: BLOCK, height: BLOCK }, (x, y) => {
    const dx = x % TREAD;
    const dy = y % TREAD;
    const isBar = dx < 2 || dy < 2;
    const heat = softNoise(x, y, { cell: 16, period: BLOCK, seed: 2011 });
    if (!isBar) canvas.set(x, y, heat > 0.55 ? STEEL[0] : INK);
    else canvas.set(x, y, dx === 0 || dy === 0 ? GRATE[4] : GRATE[2]);
  });
  return canvas;
}

function drawFurnace(frame) {
  const canvas = createCanvas(60, 78);
  paintColumn(canvas, { x: 38, y: 2, width: 11, height: 24 }, { ramp: STEEL, flutes: 0 });
  fillRect(canvas, { x: 36, y: 2, width: 15, height: 3 }, STEEL[4]);
  eachPixel({ x: 5, y: 22, width: 50, height: 49 }, (x, y, column, row) => {
    const seam = row % 7 === 6 || (column + (Math.floor(row / 7) % 2) * 6) % 12 === 0;
    const dome = row < 9 && Math.hypot((column - 24.5) / 25, (row - 9) / 9) > 1;
    if (dome) return;
    canvas.set(
      x,
      y,
      seam
        ? BRICK[0]
        : toneAt(
            BRICK,
            0.66 - (column / 50) * 0.36 + (hash(column >> 3, row >> 3, 2021) - 0.5) * 0.14,
          ),
    );
  });
  [30, 63].forEach((y) => fillRect(canvas, { x: 5, y, width: 50, height: 3 }, STEEL[3]));
  [8, 20, 38, 50].forEach((x) => [31, 64].forEach((y) => canvas.set(x, y, STEEL[5])));
  fillEllipse(canvas, { x: 29, y: 52, radiusX: 13, radiusY: 14 }, (x, y) => {
    if (y < 63) canvas.set(x, y, STEEL[2]);
  });
  fillEllipse(canvas, { x: 29, y: 52, radiusX: 10, radiusY: 11 }, (x, y, nx, ny) => {
    if (y < 63)
      canvas.set(x, y, toneAt(MELT, 0.5 + ny * 0.4 + Math.sin(nx * 5 + frame * 1.57) * 0.12));
  });
  outline(canvas, INK);
  castShadow(canvas, INK, { lift: 6, reach: 0.47, height: 5 });
  paintFlame(canvas, { x: 29, y: 61, width: 14, height: 17 }, { frame });
  for (let puff = 0; puff < 2; puff += 1) {
    const rise = (frame * 2 + puff * 4) % 8;
    canvas.set(43 + puff, 1 + (rise >> 2), STEEL[4], 120);
  }
  paintGlow(canvas, { x: 29, y: 56, radius: 21 }, { color: MELT[3], frame });
  return canvas;
}

function drawPress(frame) {
  const canvas = createCanvas(44, 68);
  const drop = [0, 2, 13, 6][frame];
  [4, 34].forEach((x) =>
    paintColumn(canvas, { x, y: 8, width: 6, height: 50 }, { ramp: STEEL, flutes: 0 }),
  );
  shadeRect(
    canvas,
    { x: 1, y: 3, width: 42, height: 9 },
    { light: BRASS[3], mid: BRASS[2], dark: BRASS[0] },
  );
  paintColumn(
    canvas,
    { x: 18, y: 12, width: 8, height: 12 + drop },
    { ramp: STEEL.slice(1), flutes: 0 },
  );
  shadeRect(
    canvas,
    { x: 11, y: 22 + drop, width: 22, height: 11 },
    { light: STEEL[5], mid: STEEL[3], dark: STEEL[1] },
  );
  shadeRect(
    canvas,
    { x: 2, y: 52, width: 40, height: 11 },
    { light: STEEL[4], mid: STEEL[2], dark: STEEL[0] },
  );
  fillRect(canvas, { x: 14, y: 48, width: 16, height: 4 }, frame === 2 ? MELT[5] : MELT[3]);
  outline(canvas, INK);
  castShadow(canvas, INK, { lift: 5, reach: 0.47, height: 4 });
  if (frame === 2) {
    [
      [9, 44],
      [34, 43],
      [6, 48],
      [37, 47],
    ].forEach(([x, y]) => fillRect(canvas, { x, y, width: 2, height: 1 }, MELT[4]));
  }
  paintGlow(canvas, { x: 22, y: 49, radius: 13 }, { color: MELT[3], frame });
  return canvas;
}

function paintGear(canvas, { x, y, radius, teeth }, turn, ramp) {
  eachPixel({ width: canvas.width, height: canvas.height }, (px, py) => {
    const dx = px - x;
    const dy = py - y;
    const reach = Math.hypot(dx, dy);
    const angle = ((Math.atan2(dy, dx) / TURN + 1) * teeth + turn) % 1;
    const rim = angle < 0.5 ? radius : radius - 3;
    if (reach > rim || reach < radius * 0.2) return;
    const spoke = ((Math.atan2(dy, dx) / TURN + 1) * 5 + (turn * 5) / teeth) % 1;
    const isHole = reach < radius * 0.66 && reach > radius * 0.36 && spoke > 0.32;
    if (isHole) return;
    canvas.set(px, py, toneAt(ramp, 0.58 - ((dx + dy) / radius) * 0.24));
  });
}

function drawGears(frame) {
  const canvas = createCanvas(48, 48);
  const turn = frame / 4;
  paintGear(canvas, { x: 17, y: 18, radius: 16, teeth: 10 }, turn, BRASS);
  paintGear(canvas, { x: 36, y: 35, radius: 11, teeth: 7 }, 1 - turn, STEEL.slice(1));
  outline(canvas, INK);
  return canvas;
}

function drawAnvil() {
  const canvas = createCanvas(34, 32);
  shadeRect(
    canvas,
    { x: 9, y: 20, width: 15, height: 8 },
    { light: BRICK[4], mid: BRICK[2], dark: BRICK[0] },
  );
  fillRect(canvas, { x: 12, y: 14, width: 9, height: 7 }, STEEL[2]);
  eachPixel({ x: 2, y: 7, width: 28, height: 7 }, (x, y, column, row) => {
    if (column < 7 && row > column * 0.7 + 1.5) return;
    canvas.set(x, y, row === 0 ? STEEL[5] : toneAt(STEEL, 0.66 - row * 0.07));
  });
  fillRect(canvas, { x: 14, y: 5, width: 9, height: 2 }, MELT[3]);
  line(canvas, { x: 24, y: 1 }, { x: 18, y: 5 }, RUST[2]);
  outline(canvas, INK);
  return castShadow(canvas, INK, { lift: 3, reach: 0.44, height: 3 });
}

function drawIngots() {
  const canvas = createCanvas(36, 30);
  [
    [2, 18, STEEL],
    [18, 18, BRASS],
    [10, 9, STEEL],
  ].forEach(([x, y, ramp]) =>
    eachPixel({ x, y, width: 16, height: 9 }, (px, py, column, row) => {
      const slope = Math.max(0, 3 - row);
      if (column < slope || column > 15 - slope) return;
      canvas.set(
        px,
        py,
        row < 3 ? ramp.at(-1) : row === 3 ? ramp[3] : ramp[2 - Math.floor(row / 7)],
      );
    }),
  );
  outline(canvas, INK);
  return castShadow(canvas, INK, { lift: 3, reach: 0.48, height: 3 });
}

function drawCrucible(frame) {
  const canvas = createCanvas(38, 52);
  [5, 29].forEach((x) => fillRect(canvas, { x, y: 14, width: 4, height: 33 }, STEEL[2]));
  for (let row = 0; row < 20; row += 1) {
    const half = 13 - row * 0.28;
    for (let dx = -half; dx <= half; dx += 1) {
      canvas.set(
        18.5 + dx,
        16 + row,
        toneAt(STEEL.slice(0, 5), 0.6 - (dx / half) * 0.32 + (row === 4 ? 0.2 : 0)),
      );
    }
  }
  fillEllipse(canvas, { x: 18, y: 16, radiusX: 13, radiusY: 4 }, (x, y) =>
    canvas.set(x, y, STEEL[4]),
  );
  fillEllipse(canvas, { x: 18, y: 16, radiusX: 10, radiusY: 2 }, (x, y, nx) =>
    canvas.set(x, y, MELT[Math.sin(nx * 5 + frame * 1.57) > 0 ? 5 : 4]),
  );
  fillRect(canvas, { x: 27, y: 18, width: 3, height: 14 + (frame % 4) }, MELT[4]);
  fillRect(canvas, { x: 3, y: 46, width: 32, height: 3 }, STEEL[1]);
  outline(canvas, INK);
  castShadow(canvas, INK, { lift: 3, reach: 0.44, height: 3 });
  paintGlow(canvas, { x: 18, y: 15, radius: 15 }, { color: MELT[3], frame });
  return canvas;
}

function drawBelt(shape, phase) {
  const canvas = createCanvas(16, 16);
  const isUpright = (shape & 5) !== 0 && (shape & 10) === 0;
  eachPixel({ width: 16, height: 16 }, (x, y) => {
    const across = isUpright ? x : y;
    const along = isUpright ? y : x;
    if (across === 0 || across === 15) return canvas.set(x, y, INK);
    if (across < 3 || across > 12) return canvas.set(x, y, (along >> 2) % 2 ? BRASS[2] : STEEL[3]);
    const chevron = (along + Math.abs(across - 7.5) - phase * 2 + 32) % 8 < 2;
    return canvas.set(x, y, chevron ? STEEL[4] : STEEL[across === 3 ? 0 : 1]);
  });
  return canvas;
}

function drawChains(frame) {
  const canvas = createCanvas(24, 28);
  [4, 12, 19].forEach((x, index) => {
    const long = [20, 25, 14][index];
    for (let y = 0; y < long; y += 1) {
      const sway = Math.round([0, 1, 0, -1][(frame + index) % 4] * (y / long) ** 2);
      const isFlat = y % 5 < 3;
      canvas.set(x + sway, y, STEEL[isFlat ? 4 : 3]);
      if (isFlat) canvas.set(x + 2 + sway, y, STEEL[2]);
      if (y % 5 === 0 || y % 5 === 2) canvas.set(x + 1 + sway, y, STEEL[3]);
    }
  });
  return canvas;
}

function drawGauge(frame) {
  const canvas = createCanvas(16, 16);
  fillEllipse(canvas, { x: 8, y: 8, radiusX: 6 }, (x, y) => canvas.set(x, y, BRASS[2]));
  fillEllipse(canvas, { x: 8, y: 8, radiusX: 4 }, (x, y) => canvas.set(x, y, STEEL[5]));
  const angle = -2.4 + frame * 0.55;
  line(canvas, { x: 8, y: 8 }, { x: 8 + Math.cos(angle) * 4, y: 8 + Math.sin(angle) * 4 }, RUST[2]);
  return outline(canvas, INK);
}

function drawDrum() {
  const canvas = createCanvas(16, 16);
  paintColumn(canvas, { x: 3, y: 2, width: 10, height: 12 }, { ramp: RUST, flutes: 0 });
  [2, 7, 13].forEach((y) => fillRect(canvas, { x: 3, y, width: 10, height: 1 }, STEEL[4]));
  return outline(canvas, INK);
}

function drawCatwalk() {
  const canvas = createCanvas(48, 56);
  eachPixel({ x: 1, y: 1, width: 46, height: 50 }, (x, y, column, row) => {
    const isRail = column < 4 || column > 41;
    const isBar = column % 6 < 2 || row % 6 < 2;
    const stripe = Math.floor((column + row) / 4) % 2 ? BRASS[2] : INK;
    canvas.set(
      x,
      y,
      isRail ? stripe : isBar ? GRATE[column % 6 === 0 || row % 6 === 0 ? 4 : 2] : MELT[0],
    );
  });
  return outline(canvas, INK);
}

const PIPES = {
  rise: 9,
  inset: 2,
  ink: INK,
  lit: STEEL[5],
  lip: STEEL[1],
  top: (x, y) => ((x + y) % 16 === 0 ? BRASS[2] : STEEL[3]),
  face: (x, row) => (x % 16 < 3 ? BRASS[1] : STEEL[row < 3 ? 3 : row < 6 ? 2 : 1]),
};
const BELT_SHAPES = 16;
const BELT_PHASES = 4;

export function drawFoundry() {
  const wall = createCanvas(16, 16);
  shadeRect(
    wall,
    { x: 0, y: 0, width: 16, height: 16 },
    { light: CAP[4], mid: CAP[2], dark: CAP[0] },
  );
  return composeBiome({
    id: 'foundry',
    edges: 'straight',
    floor: drawPlates(),
    path: drawGrating(),
    wall,
    passage: [INK, CAP[0], CAP[1], GRATE[0]],
    gate: { ramp: STEEL, band: [BRASS[0], BRASS[2], BRASS[3]], ink: INK },
    breakable: drawDrum(),
    frame: drawMasonryFrame({
      ramp: BRICK,
      cap: CAP,
      joint: BRICK[0],
      ink: INK,
      trim: BRASS[2],
      post: BRASS,
      seed: 2031,
      brick: { width: 12, height: 5 },
    }),
    hazard: {
      frameMs: 200,
      bank: 7,
      foam: MELT[5],
      frames: framesOf(LIQUID_FRAMES, (frame) => drawMagma(frame, { ramp: MELT, seed: 67 })),
    },
    props: {
      furnace: tall(3, 2, framesOf(FLAME_FRAMES, drawFurnace), { frameMs: 120 }),
      press: tall(2, 1, framesOf(4, drawPress), { frameMs: 260 }),
      crucible: tall(2, 1, framesOf(4, drawCrucible), { frameMs: 180 }),
      anvil: tall(2, 1, drawAnvil()),
      ingots: tall(2, 1, drawIngots()),
      pipes: tall(1, 1, drawJoined(PIPES), { joins: [] }),
      gears: flat(3, 3, framesOf(4, drawGears), { frameMs: 120 }),
      belt: flat(
        1,
        1,
        framesOf(BELT_PHASES * BELT_SHAPES, (index) =>
          drawBelt(index % BELT_SHAPES, Math.floor(index / BELT_SHAPES)),
        ),
        { frameMs: 110, joins: ['press', 'furnace'] },
      ),
      catwalk: flat(3, 3, drawCatwalk(), { spansHazard: true, drop: 4 }),
      chains: onWall(1, 1, framesOf(4, drawChains), { frameMs: 360, drop: 10 }),
      gauge: onWall(1, 1, framesOf(4, drawGauge), { frameMs: 300, drop: 0 }),
    },
  });
}
