import { createCanvas, fillEllipse, fillRect, line, outline } from '../capsuleArt/pixelCanvas.js';
import { eachPixel, hash, softNoise, toneAt } from './brush.js';
import { paintFoliage } from './foliage.js';
import { composeBiome, flat, framesOf, onWall, tall } from './kit/biome.js';
import { SWAY, drawBlades } from './kit/flora.js';
import { drawNaturalFrame, strataFace } from './kit/frames.js';
import { BLOCK, PEBBLES, TUFTS, drawFlagstones, drawSoil } from './kit/ground.js';
import { drawJoined } from './kit/joined.js';
import { LIQUID_FRAMES } from './kit/liquid.js';
import { castShadow, drawBoulder } from './kit/rock.js';
import { drawPillar, drawUrn } from './kit/stone.js';

const INK = 0x2a3a5c;
const TURF = [0x7fa96a, 0x8db876, 0x9cc683, 0xaed494, 0xcbe7ad];
const MARBLE = [0x8b98b4, 0xa6b2ca, 0xc1cbdd, 0xdbe2ec, 0xf5f8fc];
const CLOUD = [0x9db5da, 0xb7cbe8, 0xd0def2, 0xe5edf9, 0xf6f9fe, 0xffffff];
const SKY = [0x4f8fd0, 0x62a0dc, 0x7ab2e6, 0x95c5ee];
const CLIFF = [0x5b6a8c, 0x7483a5, 0x909dbb, 0xb0bbd2, 0xd3dae7];
const WOOD = [0x4c3a35, 0x6e5548, 0x92745d, 0xb69577, 0xd9bc98];
const SILK = [0xc23b4e, 0xee6a62, 0x2f7fc0, 0x5fb0e8, 0xf2b63c, 0xffe07a];
const GOLD = [0x8f661f, 0xcb992f, 0xf5d163];
const TURN = Math.PI * 2;

function drawSky(frame) {
  const canvas = createCanvas(BLOCK, BLOCK);
  const drift = Math.round((frame / LIQUID_FRAMES) * BLOCK);
  eachPixel({ width: BLOCK, height: BLOCK }, (x, y) => {
    const at = (x + drift) % BLOCK;
    const puff =
      softNoise(at, y, { cell: 16, period: BLOCK, seed: 1301 }) * 0.65 +
      softNoise(at, y, { cell: 8, period: BLOCK, seed: 1302 }) * 0.35;
    if (puff > 0.66) canvas.set(x, y, CLOUD[5]);
    else if (puff > 0.58) canvas.set(x, y, CLOUD[3]);
    else canvas.set(x, y, toneAt(SKY, 0.25 + puff));
  });
  return canvas;
}

function drawPinwheel(frame) {
  const canvas = createCanvas(44, 62);
  fillRect(canvas, { x: 20, y: 22, width: 3, height: 35 }, WOOD[2]);
  fillRect(canvas, { x: 20, y: 22, width: 1, height: 35 }, WOOD[4]);
  const turn = (frame / 6) * (TURN / 4);
  eachPixel({ width: 44, height: 44 }, (x, y) => {
    const dx = x - 21;
    const dy = y - 21;
    const reach = Math.hypot(dx, dy);
    if (reach > 19 || reach < 2) return;
    const angle = (((Math.atan2(dy, dx) + turn) / TURN) * 4 + 4) % 1;
    const wide = 0.62 - (reach / 19) * 0.24;
    if (angle > wide) return;
    const blade = Math.floor((((Math.atan2(dy, dx) + turn) / TURN) * 4 + 4) % 4);
    const pair = blade % 2 === 0 ? [SILK[0], SILK[1]] : [SILK[2], SILK[3]];
    canvas.set(x, y, pair[angle < wide * 0.5 ? 1 : 0]);
  });
  fillEllipse(canvas, { x: 21, y: 21, radiusX: 3 }, (x, y, nx) =>
    canvas.set(x, y, GOLD[nx < 0 ? 2 : 1]),
  );
  outline(canvas, INK);
  return castShadow(canvas, INK, { lift: 5, reach: 0.28, height: 3 });
}

function drawKiteTotem(frame) {
  const canvas = createCanvas(36, 60);
  fillRect(canvas, { x: 15, y: 8, width: 5, height: 47 }, WOOD[2]);
  fillRect(canvas, { x: 15, y: 8, width: 1, height: 47 }, WOOD[4]);
  [
    [18, SILK[4]],
    [30, SILK[1]],
    [42, SILK[3]],
  ].forEach(([y, color]) => fillRect(canvas, { x: 14, y, width: 7, height: 4 }, color));
  fillEllipse(canvas, { x: 17, y: 7, radiusX: 5 }, (x, y, nx, ny) =>
    canvas.set(x, y, GOLD[nx + ny < 0 ? 2 : 1]),
  );
  [-1, 1].forEach((side) => {
    for (let feather = 0; feather < 4; feather += 1) {
      const lift = SWAY[(frame + feather) % 4] * 0.8;
      const from = { x: 17 + side * 3, y: 13 + feather };
      const to = { x: 17 + side * (15 - feather * 2), y: 7 + feather * 5 + lift };
      [0, 1, 2].forEach((thick) =>
        line(
          canvas,
          { ...from, y: from.y + thick },
          { ...to, y: to.y + thick },
          thick === 2 ? CLOUD[0] : CLOUD[5],
        ),
      );
    }
  });
  outline(canvas, INK);
  return castShadow(canvas, INK, { lift: 4, reach: 0.3, height: 3 });
}

function drawNest() {
  const canvas = createCanvas(54, 38);
  const eggs = [
    [17, 14, SILK[3]],
    [27, 11, CLOUD[4]],
    [36, 15, SILK[5]],
  ];
  fillEllipse(canvas, { x: 26, y: 18, radiusX: 24, radiusY: 10 }, (x, y) =>
    canvas.set(x, y, WOOD[hash(x >> 1, y, 1311) > 0.5 ? 1 : 0]),
  );
  eggs.forEach(([x, y, color]) =>
    fillEllipse(canvas, { x, y, radiusX: 5, radiusY: 7 }, (px, py, nx, ny) => {
      const spot = hash(px >> 1, py >> 1, 1312) > 0.86;
      canvas.set(px, py, spot ? MARBLE[1] : nx + ny > 0.7 ? CLOUD[0] : color);
    }),
  );
  fillEllipse(canvas, { x: 26, y: 23, radiusX: 25, radiusY: 10 }, (x, y, nx, ny) => {
    if (ny < -0.1) return;
    const twig = hash((x + y) >> 2, y, 1313) - 0.5;
    canvas.set(x, y, toneAt(WOOD, 0.62 - ny * 0.32 - nx * 0.15 + twig * 0.5));
  });
  outline(canvas, INK);
  return castShadow(canvas, INK, { lift: 5, reach: 0.47, height: 4 });
}

function drawCloudPuff(frame) {
  const canvas = createCanvas(44, 34);
  const bob = frame % 2;
  const clumps = [
    { x: 11, y: 20 + bob, radius: 9 },
    { x: 32, y: 20 + bob, radius: 9 },
    { x: 21, y: 13 + bob, radius: 11, front: 0.2, lift: 0.1 },
    { x: 22, y: 22 + bob, radius: 9, front: 0.3 },
  ];
  paintFoliage(canvas, clumps, { ramp: CLOUD, seed: 1321 });
  outline(canvas, 0x7f98c4);
  return castShadow(canvas, INK, { lift: 4, reach: 0.4, height: 3 });
}

function drawFeathers() {
  const canvas = createCanvas(16, 16);
  [
    [3, 12, 9, 4, CLOUD[5], CLOUD[1]],
    [9, 13, 14, 8, SILK[3], SILK[2]],
  ].forEach(([x, y, tx, ty, light, dark]) => {
    line(canvas, { x, y }, { x: tx, y: ty }, light);
    line(canvas, { x: x + 1, y }, { x: tx + 1, y: ty + 1 }, light);
    line(canvas, { x: x + 1, y: y + 1 }, { x: tx + 1, y: ty + 2 }, dark);
  });
  return canvas;
}

function drawWindGust(frame) {
  const canvas = createCanvas(48, 16);
  for (let ribbon = 0; ribbon < 3; ribbon += 1) {
    const start = ((frame * 12 + ribbon * 17) % 60) - 12;
    for (let step = 0; step < 18; step += 1) {
      const fade = Math.sin((step / 18) * Math.PI) * 210;
      canvas.set(start + step, 3 + ribbon * 5 + Math.sin(step / 3) * 1.4, CLOUD[5], fade);
    }
  }
  return canvas;
}

function drawBanner(frame) {
  const canvas = createCanvas(20, 30);
  fillRect(canvas, { x: 1, y: 0, width: 17, height: 2 }, GOLD[1]);
  for (let y = 2; y < 27; y += 1) {
    const sway = Math.round(SWAY[(frame + (y >> 3)) % 4] * (y / 27));
    const notch = y > 22 ? y - 22 : 0;
    for (let x = 3; x < 16; x += 1) {
      if (Math.abs(x - 9) < notch) continue;
      const isWing = Math.abs(Math.abs(x - 9) - (13 - y) * 0.7) < 1.2 && y > 6 && y < 14;
      canvas.set(x + sway, y, isWing ? CLOUD[5] : x < 6 ? SILK[3] : SILK[2]);
    }
  }
  return outline(canvas, INK);
}

function drawSkyBridge() {
  const canvas = createCanvas(48, 56);
  eachPixel({ x: 1, y: 1, width: 46, height: 48 }, (x, y, column, row) => {
    const moved = column + (Math.floor(row / 12) % 2) * 8;
    const seam = row % 12 === 11 || moved % 16 === 15;
    const own = (hash(moved >> 4, Math.floor(row / 12), 1331) - 0.5) * 0.3;
    canvas.set(x, y, seam ? CLIFF[0] : toneAt(MARBLE, 0.68 + own + (row % 12 === 0 ? 0.2 : 0)));
  });
  fillRect(canvas, { x: 1, y: 49, width: 46, height: 5 }, CLIFF[1]);
  return outline(canvas, INK);
}

const PARAPET = {
  rise: 10,
  ink: INK,
  lit: MARBLE[4],
  lip: MARBLE[1],
  top: (x, y) => MARBLE[hash(x >> 1, y >> 1, 1341) > 0.7 ? 4 : 3],
  face: (x, row) => (row % 5 === 4 || (x + (row > 4 ? 4 : 0)) % 8 === 0 ? CLIFF[1] : MARBLE[1]),
};

export function drawPeaks() {
  const floor = drawSoil({
    ramp: TURF.slice(0, 4),
    seed: 1351,
    details: [
      { count: 14, shapes: TUFTS, colors: { h: TURF[4], m: TURF[3], d: TURF[0] } },
      { count: 7, shapes: PEBBLES, colors: { h: MARBLE[4], m: MARBLE[2], d: MARBLE[0] } },
      { count: 7, shapes: [['p']], colors: { p: 0xffffff } },
    ],
  });
  const wall = createCanvas(16, 16);
  paintFoliage(wall, [{ x: 8, y: 8, radius: 18 }], { ramp: CLOUD, seed: 1352 });
  return composeBiome({
    id: 'peaks',
    edges: 'organic',
    floor,
    path: drawFlagstones({ ramp: MARBLE, joint: CLIFF[1], seed: 1353 }),
    wall,
    passage: [INK, CLIFF[0], CLIFF[1], CLIFF[2]],
    gate: { ramp: WOOD, band: GOLD, ink: INK },
    breakable: drawUrn({ ramp: MARBLE, ink: INK, band: SILK[3] }),
    frame: drawNaturalFrame({
      ink: 0x7f98c4,
      seed: 1355,
      post: WOOD,
      rim: { step: 14, size: 13 },
      paintFace: strataFace({ ramp: CLIFF, ink: INK, seed: 1356 }),
      paintMass: (canvas, clumps) => paintFoliage(canvas, clumps, { ramp: CLOUD, seed: 1357 }),
    }),
    hazard: { frameMs: 420, bank: 9, frames: framesOf(LIQUID_FRAMES, drawSky) },
    props: {
      pinwheel: tall(2, 1, framesOf(6, drawPinwheel), { frameMs: 70 }),
      totem: tall(1, 1, framesOf(4, drawKiteTotem), { frameMs: 260 }),
      nest: tall(3, 2, drawNest()),
      cloudPuff: tall(2, 1, framesOf(2, drawCloudPuff), { frameMs: 720 }),
      pillar: tall(1, 1, drawPillar({ ramp: MARBLE, ink: INK })),
      brokenPillar: tall(1, 1, drawPillar({ ramp: MARBLE, ink: INK, broken: true, seed: 3 })),
      bigRock: tall(2, 2, drawBoulder({ ramp: CLIFF, ink: INK, seed: 1361 }, 2)),
      parapet: tall(1, 1, drawJoined(PARAPET), { joins: [] }),
      feathers: flat(1, 1, drawFeathers()),
      gust: flat(3, 1, framesOf(5, drawWindGust), { frameMs: 130 }),
      tallGrass: flat(
        1,
        1,
        framesOf(4, (frame) =>
          drawBlades(frame, { colors: [0x4d8050, TURF[1], TURF[4]], seed: 1362 }),
        ),
        { frameMs: 240 },
      ),
      skyBridge: flat(3, 3, drawSkyBridge(), { spansHazard: true, drop: 4 }),
      banner: onWall(1, 1, framesOf(4, drawBanner), { frameMs: 260, drop: 10 }),
    },
  });
}
