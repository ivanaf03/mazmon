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
import { FLAME_FRAMES, drawBrazier, paintFlame, paintGlow } from './kit/fire.js';
import { SWAY } from './kit/flora.js';
import { drawMasonryFrame } from './kit/frames.js';
import { BLOCK, drawFlagstones } from './kit/ground.js';
import { drawJoined } from './kit/joined.js';
import { LIQUID_FRAMES, drawMagma } from './kit/liquid.js';
import { castShadow, drawSpikes } from './kit/rock.js';
import { drawPillar, drawUrn } from './kit/stone.js';

const INK = 0x140c18;
const SLAB = [0x3d3145, 0x493a51, 0x56455f, 0x665370, 0x80698a];
const JOINT = 0x261c2e;
const SCALE = [0x5a1626, 0x7c1f30, 0xa22c3a, 0xc8444a, 0xea7468];
const BRICK = [0x2f2338, 0x413049, 0x55405e, 0x6e5578, 0x907398];
const CAP = [0x231a2b, 0x31253b, 0x40314c, 0x534062, 0x725a83];
const GOLD = [0x7a4c12, 0xb67c1c, 0xecb42f, 0xffdb68, 0xfff8cc];
const JADE = [0x14443f, 0x1f6a5c, 0x31947a, 0x5dc29c, 0xb0ecc8];
const LAVA = [0x6e1a14, 0xa62c16, 0xd84a18, 0xf47a22, 0xfdb63a, 0xfff0a0];
const DRAGON_FIRE = [0x2a2f8c, 0x3f56d0, 0x6a8cf4, 0xa9c8ff, 0xf4faff];
const BONE = [0x8b7a6b, 0xb8a791, 0xdfd1ba, 0xf8efdd];
const GEMS = [0xe04848, 0x4aa8f0, 0x5fd68a];

function drawScales() {
  const canvas = createCanvas(BLOCK, BLOCK);
  eachPixel({ width: BLOCK, height: BLOCK }, (x, y) => {
    const row = Math.floor(y / 8);
    const moved = (x + (row % 2) * 8) % BLOCK;
    const dx = (moved % 16) - 7.5;
    const dy = y % 8;
    const reach = Math.hypot(dx, dy * 1.05 + 1);
    const isEdge = Math.abs(reach - 8.4) < 0.9;
    const own = (hash(Math.floor(moved / 16), row, 1901) - 0.5) * 0.24;
    const light = 0.62 - (dx / 8) * 0.14 - (reach > 8.4 ? 0.3 : dy * 0.04) + own;
    canvas.set(x, y, isEdge ? SCALE[0] : toneAt(SCALE.slice(0, 4), light));
  });
  return canvas;
}

function drawDragonStatue(frame) {
  const canvas = createCanvas(50, 70);
  shadeRect(
    canvas,
    { x: 6, y: 52, width: 38, height: 12 },
    { light: BRICK[4], mid: BRICK[2], dark: BRICK[0] },
  );
  fillRect(canvas, { x: 9, y: 56, width: 32, height: 2 }, GOLD[2]);
  [-1, 1].forEach((side) => {
    for (let rib = 0; rib < 9; rib += 1) {
      const from = { x: 25 + side * 5, y: 26 + rib };
      const to = { x: 25 + side * (22 - rib * 1.4), y: 8 + rib * 4 };
      [0, 1, 2].forEach((thick) =>
        line(
          canvas,
          { ...from, y: from.y + thick },
          { ...to, y: to.y + thick },
          JADE[rib % 3 === 0 ? 4 : side < 0 ? 2 : 1],
        ),
      );
    }
  });
  fillEllipse(canvas, { x: 25, y: 40, radiusX: 10, radiusY: 13 }, (x, y, nx, ny) => {
    const belly = Math.abs(nx) < 0.42 && y > 32;
    canvas.set(x, y, belly ? GOLD[y % 4 === 0 ? 1 : 3] : toneAt(JADE, 0.6 - nx * 0.3 - ny * 0.15));
  });
  fillEllipse(canvas, { x: 25, y: 20, radiusX: 8, radiusY: 8 }, (x, y, nx, ny) =>
    canvas.set(x, y, toneAt(JADE, 0.64 - (nx + ny) * 0.24)),
  );
  fillEllipse(canvas, { x: 25, y: 26, radiusX: 6, radiusY: 4 }, (x, y, nx, ny) =>
    canvas.set(x, y, JADE[ny < 0 ? 3 : 2]),
  );
  [
    [19, 14, 12, 3],
    [31, 14, 38, 3],
  ].forEach(([x, y, tx, ty]) =>
    [0, 1, 2].forEach((side) =>
      line(canvas, { x: x + side - 1, y }, { x: tx, y: ty }, BONE[3 - side]),
    ),
  );
  [20, 28].forEach((x) =>
    fillRect(canvas, { x, y: 19, width: 3, height: 2 }, LAVA[4 + (frame % 2)]),
  );
  [22, 27].forEach((x) => canvas.set(x, 25, INK));
  outline(canvas, INK);
  castShadow(canvas, INK, { lift: 5, reach: 0.46, height: 5 });
  [21, 29].forEach((x) =>
    paintGlow(canvas, { x, y: 19, radius: 5 }, { color: LAVA[4], frame, alpha: 40 }),
  );
  return canvas;
}

function drawHoard(frame) {
  const canvas = createCanvas(56, 40);
  eachPixel({ width: 56, height: 36 }, (x, y) => {
    const dx = (x - 27.5) / 26;
    const crest = 6 + dx * dx * 26 + Math.sin(x / 3) * 1.3;
    if (y < crest || Math.abs(dx) > 1 || y > 34 - Math.abs(dx) * 3) return;
    const coin = (hash(x >> 1, y >> 1, 1911) - 0.5) * 0.7;
    canvas.set(x, y, toneAt(GOLD, 0.56 - dx * 0.2 + coin));
  });
  [
    [16, 20],
    [31, 12],
    [40, 25],
    [24, 28],
  ].forEach(([x, y], index) =>
    fillEllipse(canvas, { x, y, radiusX: 2 }, (px, py, nx, ny) =>
      canvas.set(px, py, nx + ny < -0.5 ? 0xffffff : GEMS[index % 3]),
    ),
  );
  fillRect(canvas, { x: 21, y: 6, width: 11, height: 2 }, GOLD[4]);
  [21, 26, 31].forEach((x) => fillRect(canvas, { x, y: 2, width: 1, height: 5 }, GOLD[3]));
  outline(canvas, INK);
  castShadow(canvas, INK, { lift: 5, reach: 0.48, height: 4 });
  const [x, y] = [
    [14, 17],
    [33, 9],
    [43, 22],
    [25, 24],
  ][frame];
  [-2, -1, 0, 1, 2].forEach((step) => {
    canvas.set(x + step, y, 0xffffff);
    canvas.set(x, y + step, 0xffffff);
  });
  return canvas;
}

function drawEggs(frame) {
  const canvas = createCanvas(40, 38);
  [
    [11, 21, 0],
    [28, 21, 1],
    [19, 17, 2],
  ].forEach(([x, y, index]) => {
    const wobble = index === 2 ? SWAY[frame] * 0.8 : 0;
    fillEllipse(
      canvas,
      { x: Math.round(x + wobble), y, radiusX: 7, radiusY: 10 },
      (px, py, nx, ny) => {
        const mark = Math.sin(nx * 6 + index) * 3 + ny * 9;
        const ramp = [SCALE, JADE, DRAGON_FIRE][index];
        canvas.set(px, py, Math.abs(mark) < 1.3 ? BONE[3] : toneAt(ramp, 0.66 - (nx + ny) * 0.24));
      },
    );
  });
  for (let twig = 0; twig < 26; twig += 1) {
    const x = 2 + hash(twig, 0, 1921) * 28;
    const y = 27 + hash(twig, 1, 1921) * 6;
    line(canvas, { x, y }, { x: x + 8, y: y + (hash(twig, 2, 1921) - 0.5) * 6 }, BONE[twig % 3]);
  }
  outline(canvas, INK);
  return castShadow(canvas, INK, { lift: 4, reach: 0.46, height: 3 });
}

function drawClaws() {
  return drawSpikes(
    [
      { x: 10, base: 37, height: 31, width: 11, lean: 7 },
      { x: 21, base: 38, height: 34, width: 12, lean: 4 },
      { x: 31, base: 37, height: 26, width: 10, lean: 4 },
    ],
    {
      size: { width: 42, height: 42 },
      ramp: [BONE[0], ...BONE],
      ink: INK,
      shadow: { lift: 4, reach: 0.42, height: 3 },
    },
  );
}

function drawFireMouth(frame) {
  const canvas = createCanvas(30, 34);
  fillEllipse(canvas, { x: 14, y: 11, radiusX: 11, radiusY: 9 }, (x, y, nx, ny) =>
    canvas.set(x, y, toneAt(BRICK, 0.6 - (nx + ny) * 0.24)),
  );
  fillEllipse(canvas, { x: 14, y: 14, radiusX: 7, radiusY: 5 }, (x, y) => canvas.set(x, y, INK));
  [8, 12, 16, 20].forEach((x) => fillRect(canvas, { x, y: 9, width: 2, height: 3 }, BONE[3]));
  [8, 19].forEach((x) => fillRect(canvas, { x, y: 5, width: 3, height: 2 }, LAVA[4]));
  [
    [5, 4, 1, 0],
    [23, 4, 27, 0],
  ].forEach(([x, y, tx, ty]) => line(canvas, { x, y }, { x: tx, y: ty }, BONE[2]));
  outline(canvas, INK);
  paintFlame(canvas, { x: 14, y: 18, width: 9, height: 9 }, { frame, ramp: DRAGON_FIRE });
  paintGlow(canvas, { x: 14, y: 15, radius: 14 }, { color: DRAGON_FIRE[2], frame, alpha: 30 });
  return canvas;
}

function drawBanner(frame) {
  const canvas = createCanvas(20, 32);
  fillRect(canvas, { x: 1, y: 0, width: 17, height: 2 }, GOLD[2]);
  for (let y = 2; y < 29; y += 1) {
    const sway = Math.round(SWAY[(frame + (y >> 3)) % 4] * (y / 29));
    for (let x = 3; x < 16; x += 1) {
      if (y > 23 && Math.abs(x - 9) > 29 - y) continue;
      const isEye = Math.hypot((x - 9) * 0.8, (y - 13) * 1.2) < 4;
      const isSlit = x === 9 && Math.abs(y - 13) < 3;
      const edge = x === 3 || x === 15;
      canvas.set(
        x + sway,
        y,
        isSlit ? INK : isEye ? GOLD[3] : edge ? GOLD[1] : SCALE[x < 7 ? 2 : 1],
      );
    }
  }
  return outline(canvas, INK);
}

function drawBridge() {
  const canvas = createCanvas(48, 58);
  eachPixel({ x: 1, y: 1, width: 46, height: 51 }, (x, y, column, row) => {
    const seam = row % 12 === 11 || (column + (Math.floor(row / 12) % 2) * 11) % 22 === 21;
    const own = (hash(column >> 4, Math.floor(row / 12), 1931) - 0.5) * 0.24;
    const edge = column < 3 || column > 42;
    canvas.set(x, y, edge ? GOLD[row % 6 === 0 ? 3 : 1] : seam ? JOINT : toneAt(SLAB, 0.62 + own));
  });
  fillRect(canvas, { x: 1, y: 52, width: 46, height: 4 }, BRICK[0]);
  return outline(canvas, INK);
}

const RAMPART = {
  rise: 11,
  ink: INK,
  lit: BRICK[4],
  lip: GOLD[2],
  top: (x, y) => ((x >> 2) % 2 === (y >> 2) % 2 ? BRICK[3] : BRICK[2]),
  face: (x, row) => (row % 5 === 4 || (x + (row > 4 ? 4 : 0)) % 8 === 0 ? BRICK[0] : BRICK[1]),
};

export function drawLair() {
  const wall = createCanvas(16, 16);
  shadeRect(
    wall,
    { x: 0, y: 0, width: 16, height: 16 },
    { light: CAP[4], mid: CAP[2], dark: CAP[0] },
  );
  return composeBiome({
    id: 'lair',
    edges: 'straight',
    shores: 'organic',
    floor: drawFlagstones({ ramp: SLAB, joint: JOINT, seed: 1941, wear: 0.26 }),
    path: drawScales(),
    wall,
    passage: [INK, CAP[0], CAP[1], SCALE[0]],
    gate: { ramp: BRICK, band: [GOLD[1], GOLD[2], GOLD[4]], ink: INK },
    breakable: drawUrn({ ramp: GOLD, ink: INK, band: SCALE[3] }),
    frame: drawMasonryFrame({
      ramp: BRICK,
      cap: CAP,
      joint: BRICK[0],
      ink: INK,
      trim: GOLD[1],
      post: GOLD,
      seed: 1942,
      brick: { width: 20, height: 8 },
    }),
    hazard: {
      frameMs: 210,
      bank: 5,
      foam: LAVA[5],
      frames: framesOf(LIQUID_FRAMES, (frame) => drawMagma(frame, { ramp: LAVA, seed: 66 })),
    },
    props: {
      dragonStatue: tall(3, 2, framesOf(2, drawDragonStatue), { frameMs: 600 }),
      hoard: tall(3, 1, framesOf(4, drawHoard), { frameMs: 420 }),
      dragonEggs: tall(2, 1, framesOf(4, drawEggs), { frameMs: 380 }),
      claws: tall(2, 1, drawClaws()),
      pillar: tall(1, 1, drawPillar({ ramp: BRICK, ink: INK })),
      brokenPillar: tall(1, 1, drawPillar({ ramp: BRICK, ink: INK, broken: true, seed: 8 })),
      brazier: tall(
        1,
        1,
        framesOf(FLAME_FRAMES, (frame) => drawBrazier(frame, { metal: GOLD, ink: INK })),
        {
          frameMs: 120,
        },
      ),
      rampart: tall(1, 1, drawJoined(RAMPART), { joins: [] }),
      coins: flat(1, 1, drawCoins()),
      bridge: flat(3, 3, drawBridge(), { spansHazard: true, drop: 5 }),
      fireMouth: onWall(1, 1, framesOf(FLAME_FRAMES, drawFireMouth), { frameMs: 130, drop: 8 }),
      banner: onWall(1, 1, framesOf(4, drawBanner), { frameMs: 280, drop: 12 }),
    },
  });
}

function drawCoins() {
  const canvas = createCanvas(16, 16);
  [
    [3, 11],
    [8, 8],
    [11, 12],
    [6, 13],
    [13, 5],
  ].forEach(([x, y]) =>
    fillEllipse(canvas, { x, y, radiusX: 2, radiusY: 1 }, (px, py, nx) =>
      canvas.set(px, py, GOLD[nx < 0 ? 4 : 2]),
    ),
  );
  return outline(canvas, JOINT);
}
