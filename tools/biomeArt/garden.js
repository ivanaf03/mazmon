import {
  createCanvas,
  fillEllipse,
  fillRect,
  line,
  outline,
  shadeRect,
} from '../capsuleArt/pixelCanvas.js';
import { drawRows, eachPixel, hash, toneAt } from './brush.js';
import { paintFoliage } from './foliage.js';
import { composeBiome, flat, framesOf, onWall, tall } from './kit/biome.js';
import { paintGlow } from './kit/fire.js';
import { SWAY, drawBlossoms, drawToadstool, drawTree } from './kit/flora.js';
import { drawNaturalFrame, trunkFace } from './kit/frames.js';
import { TUFTS, drawFlagstones, drawSoil } from './kit/ground.js';
import { drawJoined } from './kit/joined.js';
import { LIQUID_FRAMES, drawWaves } from './kit/liquid.js';
import { castShadow } from './kit/rock.js';

const INK = 0x3b2748;
const LAWN = [0x72b57c, 0x83c487, 0x95d193, 0xaadda1, 0xc9efb9];
const TILE = [0xd9a9c4, 0xe6bbd2, 0xf1cede, 0xf9e0ea, 0xffffff];
const JOINT = 0xb983a6;
const BLOSSOM = [0x8a3a72, 0xb65493, 0xdb78b0, 0xf2a0c8, 0xfcc8dd, 0xffecf3];
const LEAF = [0x255a4a, 0x35785a, 0x4d9a68, 0x74bb7c, 0xa8dc98, 0xdbf7c0];
const BARK = [0x4a2e3b, 0x6b4550, 0x8f6168, 0xb48486, 0xd6abaa];
const MARBLE = [0x9c8fb4, 0xbbb0cc, 0xd6cee1, 0xebe6f1, 0xffffff];
const WATER = [0x3f8fc0, 0x55a6d0, 0x70bfdf, 0x98d8ec, 0xcdf1f7, 0xffffff];
const GOLD = [0xa9762c, 0xe0ae46, 0xffe48e];
const LILAC = [0x6b4aa8, 0x8f6bcc, 0xb794e6, 0xdcc6f8, 0xf7edff];

function drawFountain(frame) {
  const canvas = createCanvas(56, 66);
  fillEllipse(canvas, { x: 27, y: 50, radiusX: 25, radiusY: 11 }, (x, y, nx, ny) =>
    canvas.set(x, y, toneAt(MARBLE, 0.55 - nx * 0.25 - ny * 0.2)),
  );
  fillEllipse(canvas, { x: 27, y: 46, radiusX: 25, radiusY: 10 }, (x, y) =>
    canvas.set(x, y, MARBLE[4]),
  );
  fillEllipse(canvas, { x: 27, y: 46, radiusX: 21, radiusY: 7 }, (x, y, nx, ny) => {
    const ring = Math.floor(Math.hypot(nx, ny) * 6 - frame * 0.5 + 8) % 2;
    canvas.set(x, y, WATER[ring ? 3 : 2]);
  });
  shadeRect(
    canvas,
    { x: 24, y: 25, width: 7, height: 21 },
    { light: MARBLE[4], mid: MARBLE[2], dark: MARBLE[0] },
  );
  fillEllipse(canvas, { x: 27, y: 25, radiusX: 13, radiusY: 5 }, (x, y, nx, ny) =>
    canvas.set(x, y, toneAt(MARBLE, 0.7 - nx * 0.25 - ny * 0.25)),
  );
  fillEllipse(canvas, { x: 27, y: 23, radiusX: 10, radiusY: 3 }, (x, y) =>
    canvas.set(x, y, WATER[3]),
  );
  [-1, 1].forEach((side) =>
    [0, 1, 2].forEach((jet) => {
      for (let step = 0; step < 24; step += 1) {
        const share = step / 24;
        const x = 27 + side * share * (8 + jet * 5);
        const y = 21 - Math.sin(share * Math.PI * 0.8) * (13 - jet * 2) + share * share * (jet * 9);
        const isLit = (step + frame * 3 + jet) % 6 < 3;
        canvas.set(x, y, WATER[isLit ? 5 : 3]);
        canvas.set(x, y + 1, WATER[isLit ? 4 : 2]);
      }
    }),
  );
  outline(canvas, INK);
  return castShadow(canvas, INK, { lift: 6, reach: 0.48, height: 5 });
}

function drawTopiary() {
  const canvas = createCanvas(28, 44);
  shadeRect(
    canvas,
    { x: 8, y: 30, width: 12, height: 10 },
    { light: TILE[4], mid: TILE[1], dark: JOINT },
  );
  fillRect(canvas, { x: 13, y: 22, width: 3, height: 9 }, BARK[2]);
  const clumps = [
    { x: 14, y: 20, radius: 8 },
    { x: 14, y: 9, radius: 6, front: 0.2, lift: 0.08 },
  ];
  paintFoliage(canvas, clumps, { ramp: LEAF, seed: 1701 });
  [
    [9, 18],
    [16, 21],
    [12, 8],
    [18, 15],
  ].forEach(([x, y]) => fillRect(canvas, { x, y, width: 2, height: 2 }, BLOSSOM[3]));
  outline(canvas, INK);
  return castShadow(canvas, INK, { lift: 4, reach: 0.4, height: 3 });
}

function drawBellflower(frame) {
  const canvas = createCanvas(32, 46);
  const sway = SWAY[frame] * 0.8;
  for (let step = 0; step < 34; step += 1) {
    const share = step / 34;
    const x = 11 + Math.sin(share * 2.2) * 9;
    canvas.set(x, 42 - step, LEAF[3]);
    canvas.set(x + 1, 42 - step, LEAF[1]);
  }
  for (let row = 0; row < 14; row += 1) {
    const half = 2 + Math.sin((row / 14) * 1.5) * 5 + (row > 11 ? 2 : 0);
    for (let dx = -half; dx <= half; dx += 1) {
      const middle = 19 + (row / 14) * sway;
      canvas.set(
        middle + dx,
        11 + row,
        toneAt(LILAC, 0.66 - (dx / half) * 0.3 - (row > 11 ? 0.2 : 0)),
      );
    }
  }
  fillEllipse(canvas, { x: Math.round(19 + sway), y: 26, radiusX: 2 }, (x, y) =>
    canvas.set(x, y, GOLD[2]),
  );
  fillEllipse(canvas, { x: 9, y: 36, radiusX: 7, radiusY: 2 }, (x, y, nx, ny) =>
    canvas.set(x, y, LEAF[ny < 0 ? 4 : 2]),
  );
  outline(canvas, INK);
  castShadow(canvas, INK, { lift: 3, reach: 0.32, height: 2 });
  paintGlow(canvas, { x: 19, y: 25, radius: 10 }, { color: GOLD[2], frame, alpha: 16 });
  return canvas;
}

function drawGazebo() {
  const canvas = createCanvas(72, 78);
  [8, 25, 44, 61].forEach((x, index) =>
    shadeRect(
      canvas,
      { x, y: 28, width: 5, height: index % 3 === 0 ? 38 : 34 },
      { light: MARBLE[4], mid: MARBLE[2], dark: MARBLE[0] },
    ),
  );
  for (let row = 0; row < 26; row += 1) {
    const half = 4 + row * 1.15 + Math.sin(row / 5) * 1.5;
    for (let dx = -half; dx <= half; dx += 1) {
      const rib = Math.floor(((dx / half + 1) / 2) * 6);
      const lit = 0.72 - (dx / half) * 0.22 - (row % 7 === 6 ? 0.18 : 0) - (rib % 2) * 0.16;
      canvas.set(36 + dx, 6 + row, toneAt(BLOSSOM.slice(1), lit));
    }
  }
  fillRect(canvas, { x: 3, y: 31, width: 66, height: 4 }, MARBLE[4]);
  fillRect(canvas, { x: 3, y: 34, width: 66, height: 1 }, MARBLE[1]);
  fillEllipse(canvas, { x: 36, y: 4, radiusX: 3 }, (x, y, nx) =>
    canvas.set(x, y, GOLD[nx < 0 ? 2 : 1]),
  );
  outline(canvas, INK);
  return castShadow(canvas, INK, { lift: 10, reach: 0.47, height: 8 });
}

function drawLantern(frame) {
  const canvas = createCanvas(26, 42);
  fillRect(canvas, { x: 12, y: 14, width: 3, height: 24 }, MARBLE[2]);
  fillRect(canvas, { x: 12, y: 14, width: 1, height: 24 }, MARBLE[4]);
  fillRect(canvas, { x: 9, y: 36, width: 9, height: 3 }, MARBLE[1]);
  fillEllipse(canvas, { x: 13, y: 10, radiusX: 5, radiusY: 6 }, (x, y, nx, ny) =>
    canvas.set(x, y, nx + ny < -0.4 ? TILE[4] : BLOSSOM[4 - (frame % 2)]),
  );
  fillRect(canvas, { x: 10, y: 3, width: 7, height: 2 }, GOLD[1]);
  outline(canvas, INK);
  paintGlow(canvas, { x: 13, y: 10, radius: 12 }, { color: BLOSSOM[4], frame, alpha: 34 });
  return canvas;
}

const WINGS = [
  ['p.k.p', 'ppkpp', '.pkp.', '.p.p.'],
  ['.pkp.', '.pkp.', '..k..', '.....'],
];

function drawButterflies(frame) {
  const canvas = createCanvas(32, 16);
  [
    [2, 4, BLOSSOM[3]],
    [14, 8, GOLD[2]],
    [24, 2, LILAC[2]],
  ].forEach(([x, y, color], index) => {
    const lift = Math.round(SWAY[(frame + index) % 4] * 1.5);
    drawRows(canvas, { x, y: y + lift }, WINGS[(frame + index) % 2], { p: color, k: INK });
  });
  return canvas;
}

function drawPetalDrift() {
  const canvas = createCanvas(32, 16);
  for (let petal = 0; petal < 16; petal += 1) {
    const x = Math.floor(hash(petal, 0, 1711) * 29);
    const y = Math.floor(hash(petal, 1, 1711) * 14);
    fillRect(canvas, { x, y, width: 2, height: 1 }, BLOSSOM[4]);
    canvas.set(x + 1, y + 1, BLOSSOM[3]);
  }
  return canvas;
}

function drawGarland(frame) {
  const canvas = createCanvas(48, 20);
  for (let x = 0; x < 48; x += 1) {
    const y = 3 + Math.sin(((x % 24) / 24) * Math.PI) * 9;
    canvas.set(x, y, LEAF[2]);
    canvas.set(x, y + 1, LEAF[x % 3 === 0 ? 4 : 1]);
  }
  for (let bloom = 0; bloom < 7; bloom += 1) {
    const x = 1 + bloom * 7;
    const y = Math.round(3 + Math.sin(((x % 24) / 24) * Math.PI) * 9 + ((frame + bloom) % 2));
    drawRows(canvas, { x, y: y - 1 }, ['.p.', 'pcp', '.p.'], {
      p: BLOSSOM[3 + (bloom % 2)],
      c: GOLD[2],
    });
  }
  return canvas;
}

function drawHeartBox() {
  const canvas = createCanvas(16, 16);
  shadeRect(
    canvas,
    { x: 2, y: 5, width: 12, height: 10 },
    { light: BLOSSOM[5], mid: BLOSSOM[3], dark: BLOSSOM[1] },
  );
  fillRect(canvas, { x: 7, y: 5, width: 2, height: 10 }, GOLD[2]);
  shadeRect(
    canvas,
    { x: 1, y: 3, width: 14, height: 4 },
    { light: TILE[4], mid: BLOSSOM[4], dark: BLOSSOM[2] },
  );
  drawRows(canvas, { x: 5, y: 1 }, ['gg.gg.', '.gggg.'], { g: GOLD[1] });
  return outline(canvas, INK);
}

function drawArchBridge() {
  const canvas = createCanvas(48, 60);
  eachPixel({ x: 1, y: 4, width: 46, height: 50 }, (x, y, column, row) => {
    const rail = column < 4 || column > 41;
    const seam = row % 6 === 5;
    const own = (hash(Math.floor(row / 6), 0, 1721) - 0.5) * 0.2;
    canvas.set(
      x,
      y,
      rail ? BLOSSOM[column % 4 < 2 ? 2 : 1] : seam ? JOINT : toneAt(TILE, 0.6 + own),
    );
  });
  [2, 44].forEach((x) =>
    [4, 28, 51].forEach((y) =>
      fillEllipse(canvas, { x, y, radiusX: 2 }, (px, py, nx) =>
        canvas.set(px, py, GOLD[nx < 0 ? 2 : 1]),
      ),
    ),
  );
  return outline(canvas, INK);
}

const flowered = (x, y, lift) =>
  hash(x >> 1, y >> 1, 1731) > 0.9
    ? BLOSSOM[4]
    : LEAF[2 + lift + Math.floor(hash(x >> 1, (y + 1) >> 1, 1732) * 2.2)];

const HEDGE = {
  rise: 9,
  ink: INK,
  lit: LEAF[5],
  lip: LEAF[1],
  top: (x, y) => flowered(x, y, 1),
  face: (x, row) => flowered(x, row + 30, row > 6 ? -2 : -1),
};

export function drawGarden() {
  const floor = drawSoil({
    ramp: LAWN.slice(0, 4),
    seed: 1741,
    details: [
      { count: 15, shapes: TUFTS, colors: { h: LAWN[4], m: LAWN[3], d: LAWN[0] } },
      { count: 14, shapes: [['pp', '.p'], ['p']], colors: { p: BLOSSOM[4] } },
    ],
  });
  const wall = createCanvas(16, 16);
  paintFoliage(wall, [{ x: 8, y: 8, radius: 18 }], { ramp: BLOSSOM, seed: 1742 });
  return composeBiome({
    id: 'garden',
    edges: 'organic',
    floor,
    path: drawFlagstones({ ramp: TILE.slice(0, 4), joint: JOINT, seed: 1743, wear: 0.4 }),
    wall,
    passage: [INK, BARK[0], BARK[1], JOINT],
    gate: { ramp: MARBLE, band: GOLD, ink: INK },
    breakable: drawHeartBox(),
    frame: drawNaturalFrame({
      ink: INK,
      seed: 1744,
      post: MARBLE,
      paintFace: trunkFace({ ramp: BARK, ink: LEAF[0], seed: 1745, spacing: 19, girth: 8 }),
      paintMass: (canvas, clumps) => paintFoliage(canvas, clumps, { ramp: BLOSSOM, seed: 1746 }),
    }),
    hazard: {
      frameMs: 170,
      bank: 3,
      foam: WATER[5],
      frames: framesOf(LIQUID_FRAMES, (frame) => drawWaves(frame, { ramp: WATER, seed: 63 })),
    },
    props: {
      cherry: tall(
        2,
        2,
        framesOf(4, (frame) =>
          drawTree(frame, { crown: BLOSSOM, bark: BARK, ink: INK, seed: 1751, shape: 'wide' }),
        ),
        { frameMs: 420 },
      ),
      fountain: tall(3, 2, framesOf(4, drawFountain), { frameMs: 120 }),
      gazebo: tall(4, 2, drawGazebo()),
      topiary: tall(1, 1, drawTopiary()),
      bellflower: tall(1, 1, framesOf(4, drawBellflower), { frameMs: 400 }),
      toadstool: tall(
        2,
        2,
        framesOf(4, (frame) =>
          drawToadstool(frame, {
            cap: LILAC,
            stem: MARBLE.slice(1),
            spots: [LILAC[3], LILAC[4]],
            ink: INK,
            seed: 1752,
          }),
        ),
        { frameMs: 480, drop: 1 },
      ),
      hedge: tall(1, 1, drawJoined(HEDGE), { joins: [] }),
      lantern: tall(1, 1, framesOf(4, drawLantern), { frameMs: 420 }),
      butterflies: flat(2, 1, framesOf(4, drawButterflies), { frameMs: 160 }),
      petals: flat(2, 1, drawPetalDrift()),
      flowers: flat(
        1,
        1,
        framesOf(2, (frame) =>
          drawBlossoms(frame, {
            petals: [BLOSSOM[3], TILE[4], LILAC[2]],
            heart: GOLD[2],
            stem: [LEAF[1], LEAF[3]],
            seed: 9,
          }),
        ),
        { frameMs: 640 },
      ),
      archBridge: flat(3, 3, drawArchBridge(), { spansHazard: true, drop: 6 }),
      garland: onWall(3, 1, framesOf(2, drawGarland), { frameMs: 500, drop: 4 }),
      sprig: flat(1, 1, drawSprig()),
    },
  });
}

function drawSprig() {
  const canvas = createCanvas(16, 16);
  [
    [8, 14, 4, 5],
    [8, 14, 9, 3],
    [8, 14, 13, 6],
  ].forEach(([x, y, tx, ty], index) => {
    line(canvas, { x, y }, { x: tx, y: ty }, LEAF[2]);
    fillEllipse(canvas, { x: tx, y: ty, radiusX: 2 }, (px, py, nx) =>
      canvas.set(px, py, [BLOSSOM, LILAC, BLOSSOM][index][nx < 0 ? 4 : 3]),
    );
  });
  return canvas;
}
