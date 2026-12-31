import {
  createCanvas,
  fillEllipse,
  fillRect,
  line,
  outline,
  shadeRect,
} from '../capsuleArt/pixelCanvas.js';
import { eachPixel, hash, toneAt } from './brush.js';
import { paintFoliage } from './foliage.js';
import { composeBiome, flat, framesOf, onWall, tall } from './kit/biome.js';
import { SWAY, drawBlades, drawBlossoms, drawTree } from './kit/flora.js';
import { drawNaturalFrame, trunkFace } from './kit/frames.js';
import { PEBBLES, TUFTS, drawSoil } from './kit/ground.js';
import { drawJoined } from './kit/joined.js';
import { LIQUID_FRAMES, drawWaves } from './kit/liquid.js';
import { castShadow } from './kit/rock.js';
import { drawCrate } from './kit/stone.js';

const INK = 0x1f2f1d;
const GRASS = [0x5a9a3c, 0x69ab43, 0x79ba4b, 0x8dca57, 0xaadc6c];
const CROWN = [0x23512c, 0x2f6b34, 0x44873c, 0x62a546, 0x8bc557, 0xc0e47d];
const BARK = [0x3a2318, 0x573724, 0x7a5133, 0x9c6d44, 0xbd8f5c];
const DIRT = [0xb08a55, 0xbf9a62, 0xccaa70, 0xd9bb82, 0xe7cf9c];
const WATER = [0x2c6f9c, 0x3585b0, 0x429bc1, 0x64b6d2, 0xa4dbe4, 0xe8f8f4];
const STRAW = [0x8a6322, 0xb5872f, 0xd9ab43, 0xf1cc66, 0xfde79b];
const STONE = [0x5c5f63, 0x7b7f82, 0x9ca09f, 0xbcc0ba, 0xdadcd2];
const CLOTH = [0x9c2f35, 0xcf4a45, 0xec7a62, 0xf7f1e2];
const METAL = [0x4b5560, 0x7c8894, 0xb9c3c9];
const SAILS = 4;
const TURN = Math.PI * 2;

function paintSail(canvas, { x, y }, angle) {
  const across = { x: -Math.sin(angle), y: Math.cos(angle) };
  for (let step = 4; step < 27; step += 0.5) {
    const px = x + Math.cos(angle) * step;
    const py = y + Math.sin(angle) * step;
    canvas.set(px, py, BARK[1]);
    if (step < 8) continue;
    for (let side = 1; side < 7; side += 0.5) {
      const isRib = Math.round(step) % 5 === 0 || side >= 6;
      const color = isRib ? BARK[3] : CLOTH[3];
      canvas.set(px + across.x * side, py + across.y * side, color);
    }
  }
}

function drawWindmill(frame) {
  const canvas = createCanvas(64, 86);
  eachPixel({ x: 14, y: 26, width: 36, height: 54 }, (x, y, column, row) => {
    const half = 11 + row * 0.12;
    const dx = x - 31.5;
    if (Math.abs(dx) > half) return;
    const course = row % 7 === 6 || (x + Math.floor(row / 7) * 5) % 10 === 0 ? -0.14 : 0;
    canvas.set(x, y, toneAt(STONE, 0.78 - ((dx + half) / (half * 2)) * 0.6 + course));
  });
  for (let row = 0; row < 16; row += 1) {
    const half = 1 + row * 0.9;
    for (let dx = -half; dx <= half; dx += 1) {
      const shingle = row % 4 === 3 ? 0 : dx < -half * 0.2 ? 2 : 1;
      canvas.set(31.5 + dx, 11 + row, CLOTH[shingle]);
    }
  }
  fillRect(canvas, { x: 26, y: 62, width: 11, height: 18 }, BARK[1]);
  fillRect(canvas, { x: 27, y: 63, width: 9, height: 17 }, BARK[3]);
  [30, 33].forEach((x) => fillRect(canvas, { x, y: 63, width: 1, height: 17 }, BARK[1]));
  fillRect(canvas, { x: 28, y: 44, width: 7, height: 8 }, BARK[1]);
  fillRect(canvas, { x: 29, y: 45, width: 5, height: 6 }, STRAW[3]);
  outline(canvas, INK);
  castShadow(canvas, INK, { lift: 6, reach: 0.38, height: 6 });
  const blades = createCanvas(64, 86);
  for (let sail = 0; sail < SAILS; sail += 1) {
    paintSail(blades, { x: 32, y: 30 }, (sail / SAILS + frame / (SAILS * 6)) * TURN);
  }
  fillEllipse(blades, { x: 32, y: 30, radiusX: 3 }, (x, y) => blades.set(x, y, BARK[2]));
  outline(blades, INK);
  eachPixel({ width: 64, height: 86 }, (x, y) => {
    if (blades.alphaAt(x, y) === 0) return;
    const [red, green, blue] = blades.pixels.subarray(blades.offset(x, y));
    canvas.set(x, y, (red << 16) | (green << 8) | blue);
  });
  return canvas;
}

function drawHaystack() {
  const canvas = createCanvas(38, 36);
  fillEllipse(canvas, { x: 18, y: 21, radiusX: 15, radiusY: 11 }, (x, y, nx, ny) => {
    const straw = (hash(x, y >> 2, 501) - 0.5) * 0.34;
    canvas.set(x, y, toneAt(STRAW, 0.56 - nx * 0.28 - ny * 0.24 + straw));
  });
  fillEllipse(canvas, { x: 18, y: 12, radiusX: 8, radiusY: 6 }, (x, y, nx, ny) => {
    canvas.set(
      x,
      y,
      toneAt(STRAW, 0.66 - nx * 0.28 - ny * 0.2 + (hash(x, y >> 1, 502) - 0.5) * 0.3),
    );
  });
  outline(canvas, INK);
  return castShadow(canvas, INK, { lift: 5, reach: 0.46, height: 4 });
}

function drawWell() {
  const canvas = createCanvas(38, 46);
  [6, 29].forEach((x) => fillRect(canvas, { x, y: 10, width: 3, height: 22 }, BARK[2]));
  for (let row = 0; row < 9; row += 1) {
    const half = 5 + row * 1.5;
    eachPixel(
      { x: Math.round(19 - half), y: 2 + row, width: Math.round(half * 2), height: 1 },
      (x, y) => canvas.set(x, y, CLOTH[row % 3 === 2 ? 0 : x < 19 ? 2 : 1]),
    );
  }
  eachPixel({ x: 5, y: 29, width: 28, height: 13 }, (x, y, column, row) => {
    const seam = row % 5 === 4 || (column + Math.floor(row / 5) * 4) % 9 === 0 ? -0.24 : 0;
    canvas.set(x, y, toneAt(STONE, 0.78 - (column / 28) * 0.5 + seam));
  });
  fillEllipse(canvas, { x: 19, y: 28, radiusX: 14, radiusY: 4 }, (x, y) =>
    canvas.set(x, y, STONE[4]),
  );
  fillEllipse(canvas, { x: 19, y: 28, radiusX: 11, radiusY: 2 }, (x, y) =>
    canvas.set(x, y, WATER[0]),
  );
  fillRect(canvas, { x: 18, y: 11, width: 1, height: 11 }, STRAW[1]);
  shadeRect(
    canvas,
    { x: 16, y: 20, width: 6, height: 5 },
    { light: BARK[4], mid: BARK[3], dark: BARK[1] },
  );
  outline(canvas, INK);
  return castShadow(canvas, INK, { lift: 4, reach: 0.46, height: 4 });
}

function drawScarecrow(frame) {
  const canvas = createCanvas(32, 40);
  const lean = SWAY[frame] * 0.5;
  fillRect(canvas, { x: 15, y: 12, width: 2, height: 25 }, BARK[1]);
  fillRect(canvas, { x: 4, y: 17, width: 24, height: 2 }, BARK[2]);
  fillRect(canvas, { x: 9, y: 15, width: 14, height: 13 }, CLOTH[1]);
  fillRect(canvas, { x: 9, y: 15, width: 4, height: 13 }, CLOTH[2]);
  fillRect(canvas, { x: 19, y: 22, width: 3, height: 3 }, STRAW[3]);
  [3, 5, 26, 28].forEach((x) => line(canvas, { x, y: 17 }, { x: x + lean, y: 22 }, STRAW[3]));
  fillEllipse(canvas, { x: 16, y: 10, radiusX: 4 }, (x, y) => canvas.set(x, y, STRAW[4]));
  canvas.set(14, 10, INK);
  canvas.set(18, 10, INK);
  fillRect(canvas, { x: 9, y: 6, width: 14, height: 2 }, STRAW[1]);
  fillRect(canvas, { x: 12, y: 2, width: 8, height: 4 }, STRAW[2]);
  outline(canvas, INK);
  return castShadow(canvas, INK, { lift: 3, reach: 0.25, height: 2 });
}

function drawSunflower(frame) {
  const canvas = createCanvas(18, 34);
  const x = 9 + SWAY[frame] * 0.6;
  line(canvas, { x: 9, y: 31 }, { x, y: 12 }, CROWN[2]);
  line(canvas, { x: 10, y: 31 }, { x: x + 1, y: 12 }, CROWN[1]);
  [
    [5, 22],
    [13, 19],
  ].forEach(([px, py]) =>
    fillEllipse(canvas, { x: px, y: py, radiusX: 3, radiusY: 1 }, (a, b) =>
      canvas.set(a, b, CROWN[3]),
    ),
  );
  for (let petal = 0; petal < 12; petal += 1) {
    const angle = (petal / 12) * TURN;
    line(
      canvas,
      { x, y: 9 },
      { x: x + Math.cos(angle) * 6, y: 9 + Math.sin(angle) * 6 },
      STRAW[petal % 2 ? 3 : 4],
    );
  }
  fillEllipse(canvas, { x: Math.round(x), y: 9, radiusX: 2 }, (a, b) => canvas.set(a, b, BARK[1]));
  return outline(canvas, INK);
}

function drawBunting(frame) {
  const canvas = createCanvas(48, 18);
  const flags = [CLOTH[1], STRAW[3], 0x4a8fc4, CLOTH[3]];
  for (let x = 0; x < 48; x += 1) canvas.set(x, 2 + Math.sin((x / 48) * Math.PI) * 5, BARK[1]);
  for (let flag = 0; flag < 6; flag += 1) {
    const left = 2 + flag * 8;
    const top = 3 + Math.round(Math.sin(((left + 3) / 48) * Math.PI) * 5);
    for (let row = 0; row < 7; row += 1) {
      const half = 3 - row * 0.45;
      const sway = SWAY[(frame + flag) % 4] * (row / 7);
      for (let dx = -half; dx <= half; dx += 1)
        canvas.set(left + 3 + dx + sway, top + row, flags[flag % 4]);
    }
  }
  return canvas;
}

function drawHedge() {
  const canvas = createCanvas(16, 16);
  const clumps = [-8, 8, 24].flatMap((x) => [-8, 8, 24].map((y) => ({ x, y, radius: 12 })));
  paintFoliage(canvas, clumps, { ramp: CROWN, seed: 510 });
  return canvas;
}

const leafTone = (x, y, lift) =>
  CROWN[2 + lift + Math.floor(hash(x >> 1, (y + (x % 4 < 2 ? 1 : 0)) >> 1, 512) * 2.4)];

const HEDGE = {
  rise: 9,
  ink: INK,
  lit: CROWN[5],
  lip: CROWN[1],
  top: (x, y) => leafTone(x, y, 1),
  face: (x, row) => leafTone(x, row + 40, row > 6 ? -2 : -1),
};

export function drawMeadow() {
  const floor = drawSoil({
    ramp: GRASS.slice(0, 4),
    seed: 511,
    speckle: 0.985,
    details: [
      { count: 18, shapes: TUFTS, colors: { h: GRASS[4], m: GRASS[3], d: GRASS[0] } },
      { count: 7, shapes: [['p']], colors: { p: 0xfdf6d8 } },
      { count: 5, shapes: [['p']], colors: { p: 0xf6d75a } },
    ],
  });
  const path = drawSoil({
    ramp: DIRT,
    seed: 521,
    contrast: 0.7,
    details: [{ count: 9, shapes: PEBBLES, colors: { h: STONE[4], m: STONE[3], d: DIRT[0] } }],
  });
  return composeBiome({
    id: 'meadow',
    edges: 'organic',
    floor,
    path,
    wall: drawHedge(),
    passage: [INK, CROWN[0], BARK[1], DIRT[0]],
    gate: { ramp: BARK, band: METAL, ink: INK },
    breakable: drawCrate({ ramp: BARK, ink: INK, metal: METAL[1] }),
    frame: drawNaturalFrame({
      ink: INK,
      seed: 531,
      post: BARK,
      paintFace: trunkFace({ ramp: BARK, ink: 0x2b4a26, seed: 532, spacing: 15, girth: 7 }),
      paintMass: (canvas, clumps) => paintFoliage(canvas, clumps, { ramp: CROWN, seed: 533 }),
    }),
    hazard: {
      frameMs: 170,
      bank: 3,
      foam: WATER[5],
      frames: framesOf(LIQUID_FRAMES, (frame) => drawWaves(frame, { ramp: WATER })),
    },
    props: {
      windmill: tall(3, 3, framesOf(6, drawWindmill), { frameMs: 130 }),
      appleTree: tall(
        2,
        2,
        framesOf(4, (frame) =>
          drawTree(frame, {
            crown: CROWN,
            bark: BARK,
            ink: INK,
            seed: 541,
            fruit: [CLOTH[1], CLOTH[2]],
          }),
        ),
        { frameMs: 420 },
      ),
      haystack: tall(2, 2, drawHaystack(), { drop: 1 }),
      well: tall(2, 2, drawWell()),
      scarecrow: tall(1, 1, framesOf(4, drawScarecrow), { frameMs: 340 }),
      sunflower: tall(1, 1, framesOf(4, drawSunflower), { frameMs: 360 }),
      hedge: tall(1, 1, drawJoined(HEDGE), { joins: [] }),
      flowers: flat(
        1,
        1,
        framesOf(2, (frame) =>
          drawBlossoms(frame, {
            petals: [0xf6e27a, 0xffffff, 0xf08a9c, 0x8fb5ee],
            heart: 0xf0a63c,
            stem: [CROWN[2], CROWN[3]],
            seed: 3,
          }),
        ),
        { frameMs: 640 },
      ),
      tallGrass: flat(
        1,
        1,
        framesOf(4, (frame) =>
          drawBlades(frame, { colors: [CROWN[2], CROWN[3], GRASS[4]], seed: 551 }),
        ),
        { frameMs: 380 },
      ),
      bunting: onWall(3, 1, framesOf(4, drawBunting), { frameMs: 260, drop: 2 }),
    },
  });
}
