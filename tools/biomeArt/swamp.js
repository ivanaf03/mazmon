import { createCanvas, fillEllipse, fillRect, line, outline } from '../capsuleArt/pixelCanvas.js';
import { eachPixel, hash, toneAt } from './brush.js';
import { paintFoliage } from './foliage.js';
import { composeBiome, flat, framesOf, onWall, tall } from './kit/biome.js';
import { paintGlow } from './kit/fire.js';
import { SWAY, drawBlades, drawDeadTree, drawToadstool, paintTrunk } from './kit/flora.js';
import { drawNaturalFrame, trunkFace } from './kit/frames.js';
import { PEBBLES, TUFTS, drawSoil } from './kit/ground.js';
import { drawJoined } from './kit/joined.js';
import { LIQUID_FRAMES, drawWaves } from './kit/liquid.js';
import { castShadow } from './kit/rock.js';

const INK = 0x17131f;
const MUD = [0x4a5140, 0x545c46, 0x5f684d, 0x6d7756, 0x84905f];
const PLANK = [0x3f3029, 0x57443a, 0x705a4b, 0x8c7460, 0xab937a];
const VENOM = [0x3a1a55, 0x4f2470, 0x6a3390, 0x8c4fb4, 0xc18be0, 0xf0d2ff];
const LEAF = [0x1b2a26, 0x26403a, 0x345a4a, 0x4a7658, 0x6f9964, 0xa6c47a];
const BARK = [0x241b20, 0x3a2c2f, 0x55423f, 0x735b52, 0x97806e];
const CAP = [0x47205f, 0x6a2f86, 0x9047ad, 0xb96cd0, 0xdf9fec];
const STEM = [0x8b7f74, 0xb8ac98, 0xddd4bd, 0xf5efdc];
const SLIME = [0x4a7a1f, 0x74a82a, 0xa5d43f, 0xdcf785];
const IRON = [0x1d1b26, 0x312f3d, 0x4c4a5a, 0x716f80, 0xa3a2b0];
const BONE = [0x8f8574, 0xbfb59c, 0xe8e0c8];

function drawWillow(frame) {
  const canvas = createCanvas(56, 60);
  paintTrunk(canvas, { left: 22, right: 34, top: 28, bottom: 55 }, { ramp: BARK, seed: 1101 });
  const clumps = [
    { x: 14, y: 20, radius: 11 },
    { x: 42, y: 20, radius: 11 },
    { x: 28, y: 14, radius: 13, front: 0.3, lift: 0.05 },
    { x: 28, y: 24, radius: 11, front: 0.1 },
  ];
  paintFoliage(canvas, clumps, { ramp: LEAF, seed: 1102 });
  for (let strand = 0; strand < 13; strand += 1) {
    const x = 4 + strand * 4;
    const long = 13 + Math.floor(hash(strand, 0, 1103) * 13);
    for (let y = 0; y < long; y += 1) {
      const sway = SWAY[(frame + strand) % 4] * (y / long) ** 2;
      const px = x + sway;
      canvas.set(px, 22 + y, LEAF[y % 3 === 0 ? 5 : 3]);
      canvas.set(px + 1, 22 + y, LEAF[y > long - 3 ? 4 : 2]);
    }
  }
  outline(canvas, INK);
  return castShadow(canvas, INK, { lift: 6, reach: 0.42, height: 6 });
}

function drawCauldron(frame) {
  const canvas = createCanvas(40, 46);
  fillEllipse(canvas, { x: 19, y: 28, radiusX: 15, radiusY: 12 }, (x, y, nx, ny) =>
    canvas.set(x, y, toneAt(IRON, 0.52 - nx * 0.34 - ny * 0.2)),
  );
  [8, 28].forEach((x) => fillRect(canvas, { x, y: 38, width: 4, height: 5 }, IRON[1]));
  fillEllipse(canvas, { x: 19, y: 18, radiusX: 15, radiusY: 4 }, (x, y) =>
    canvas.set(x, y, IRON[4]),
  );
  fillEllipse(canvas, { x: 19, y: 18, radiusX: 12, radiusY: 3 }, (x, y) =>
    canvas.set(x, y, SLIME[1]),
  );
  [
    [11, 17],
    [18, 19],
    [25, 17],
  ].forEach(([x, y], index) => {
    const size = (frame + index) % 4;
    if (size === 3) return;
    fillEllipse(canvas, { x, y: y - size, radiusX: 1 + (size > 1 ? 1 : 0) }, (px, py, nx) =>
      canvas.set(px, py, SLIME[nx < 0 ? 3 : 2]),
    );
  });
  [9, 29].forEach((x) => fillRect(canvas, { x, y: 20, width: 2, height: 5 + (x % 4) }, SLIME[2]));
  outline(canvas, INK);
  castShadow(canvas, INK, { lift: 3, reach: 0.44, height: 3 });
  const rise = 4 + frame * 3;
  fillEllipse(canvas, { x: 15 + SWAY[frame], y: 13 - rise + 4, radiusX: 1 }, (x, y) =>
    canvas.set(x, y, SLIME[3], 170),
  );
  paintGlow(canvas, { x: 19, y: 16, radius: 15 }, { color: SLIME[2], frame });
  return canvas;
}

function drawLeakyDrum(frame) {
  const canvas = createCanvas(26, 32);
  eachPixel({ x: 5, y: 4, width: 14, height: 22 }, (x, y, column, row) => {
    const hoop = row % 9 === 0 || row === 21 ? 0.2 : 0;
    canvas.set(
      x,
      y,
      toneAt([0x4d4a1c, 0x7b7424, 0xafa62f, 0xe0d64e, 0xf8f29a], 0.7 - (column / 14) * 0.55 + hoop),
    );
  });
  fillEllipse(canvas, { x: 12, y: 13, radiusX: 3 }, (x, y) => canvas.set(x, y, INK));
  canvas.set(11, 12, 0xf8f29a);
  canvas.set(13, 12, 0xf8f29a);
  fillRect(canvas, { x: 14, y: 5, width: 3, height: 9 + (frame % 4) }, SLIME[2]);
  fillRect(canvas, { x: 14, y: 5, width: 1, height: 9 + (frame % 4) }, SLIME[3]);
  outline(canvas, INK);
  fillEllipse(canvas, { x: 14, y: 27, radiusX: 9, radiusY: 2 }, (x, y, nx, ny) => {
    if (canvas.alphaAt(x, y) < 255) canvas.set(x, y, SLIME[ny < 0 ? 2 : 1]);
  });
  return canvas;
}

function drawPuddle(frame) {
  const canvas = createCanvas(32, 16);
  fillEllipse(canvas, { x: 15, y: 8, radiusX: 14, radiusY: 6 }, (x, y, nx, ny) => {
    const reach = Math.hypot(nx, ny) + (hash(x >> 2, y >> 1, 1111) - 0.5) * 0.3;
    if (reach < 0.95) canvas.set(x, y, reach > 0.75 ? VENOM[2] : VENOM[ny < -0.3 ? 4 : 3]);
  });
  const spots = [
    [8, 8],
    [16, 6],
    [22, 9],
  ];
  const [x, y] = spots[frame % 3];
  fillEllipse(canvas, { x, y, radiusX: 2 }, (px, py, nx) =>
    canvas.set(px, py, VENOM[nx < 0 ? 5 : 4]),
  );
  return canvas;
}

function drawBones() {
  const canvas = createCanvas(16, 16);
  [
    [2, 11, 9, 5],
    [6, 13, 13, 10],
  ].forEach(([x, y, tx, ty]) => {
    line(canvas, { x, y }, { x: tx, y: ty }, BONE[2]);
    line(canvas, { x, y: y + 1 }, { x: tx, y: ty + 1 }, BONE[1]);
    [
      [x, y],
      [tx, ty],
    ].forEach(([px, py]) =>
      fillRect(canvas, { x: px - 1, y: py - 1, width: 2, height: 3 }, BONE[2]),
    );
  });
  return outline(canvas, INK);
}

function drawBoardwalk() {
  const canvas = createCanvas(48, 54);
  eachPixel({ x: 1, y: 1, width: 46, height: 50 }, (x, y, column, row) => {
    const plank = Math.floor(row / 6);
    const short = Math.floor(hash(plank, 0, 1121) * 4);
    if (column < short || column > 45 - short) return;
    const moss = hash(x >> 1, y >> 1, 1122) > 0.93;
    const own = (hash(plank, 1, 1121) - 0.5) * 0.3;
    canvas.set(x, y, row % 6 === 5 ? INK : moss ? LEAF[4] : toneAt(PLANK, 0.58 + own));
  });
  return outline(canvas, INK);
}

function drawMoss(frame) {
  const canvas = createCanvas(32, 26);
  for (let x = 1; x < 31; x += 2) {
    const long = 6 + Math.floor(hash(x, 0, 1131) * 18);
    for (let y = 0; y < long; y += 1) {
      const sway = Math.round(SWAY[(frame + x) % 4] * (y / long) ** 2);
      canvas.set(x + sway, y, LEAF[y > long - 3 ? 5 : 2 + (y % 3 === 0 ? 1 : 0)]);
    }
  }
  return canvas;
}

function drawEggs() {
  const canvas = createCanvas(16, 16);
  [
    [5, 9, 4],
    [11, 9, 4],
    [8, 5, 3],
  ].forEach(([x, y, radius]) =>
    fillEllipse(canvas, { x, y, radiusX: radius, radiusY: radius + 1 }, (px, py, nx, ny) =>
      canvas.set(px, py, nx < -0.2 && ny < -0.2 ? VENOM[5] : toneAt(VENOM, 0.62 - (nx + ny) * 0.2)),
    ),
  );
  return outline(canvas, INK);
}

const ROOTS = {
  rise: 9,
  ink: INK,
  lit: BARK[4],
  lip: BARK[1],
  top: (x, y) =>
    (x + Math.round(Math.sin(y / 2) * 2)) % 5 === 0
      ? BARK[1]
      : BARK[hash(x, y >> 2, 1141) > 0.6 ? 3 : 2],
  face: (x, row) => (hash(x >> 1, row >> 1, 1142) > 0.85 ? LEAF[4] : BARK[x % 4 === 0 ? 0 : 2]),
};

export function drawSwamp() {
  const floor = drawSoil({
    ramp: MUD.slice(0, 4),
    seed: 1151,
    contrast: 0.75,
    details: [
      { count: 16, shapes: TUFTS, colors: { h: MUD[4], m: LEAF[4], d: LEAF[1] } },
      { count: 5, shapes: PEBBLES, colors: { h: VENOM[4], m: VENOM[3], d: VENOM[1] } },
    ],
  });
  const path = drawSoil({
    ramp: PLANK.slice(1),
    seed: 1152,
    contrast: 0.5,
    details: [{ count: 10, shapes: PEBBLES, colors: { h: PLANK[4], m: PLANK[2], d: PLANK[0] } }],
  });
  const wall = createCanvas(16, 16);
  paintFoliage(wall, [{ x: 8, y: 8, radius: 18 }], { ramp: LEAF, seed: 1153 });
  return composeBiome({
    id: 'swamp',
    edges: 'organic',
    floor,
    path,
    wall,
    passage: [INK, LEAF[0], BARK[1], PLANK[0]],
    gate: { ramp: BARK, band: [SLIME[0], SLIME[1], SLIME[2]], ink: INK },
    breakable: drawEggs(),
    frame: drawNaturalFrame({
      ink: INK,
      seed: 1154,
      post: BARK,
      rim: { step: 12, size: 12 },
      paintFace: trunkFace({ ramp: BARK, ink: 0x15161c, seed: 1155, spacing: 17, girth: 9 }),
      paintMass: (canvas, clumps) => paintFoliage(canvas, clumps, { ramp: LEAF, seed: 1156 }),
    }),
    hazard: {
      frameMs: 200,
      bank: 3,
      foam: VENOM[5],
      frames: framesOf(LIQUID_FRAMES, (frame) => drawWaves(frame, { ramp: VENOM, seed: 58 })),
    },
    props: {
      willow: tall(2, 2, framesOf(4, drawWillow), { frameMs: 420 }),
      toadstool: tall(
        2,
        2,
        framesOf(4, (frame) =>
          drawToadstool(frame, {
            cap: CAP,
            stem: STEM,
            spots: [SLIME[1], SLIME[3]],
            ink: INK,
            seed: 1161,
          }),
        ),
        { frameMs: 480, drop: 1 },
      ),
      smallToadstool: tall(
        1,
        1,
        drawToadstool(0, {
          cap: CAP,
          stem: STEM,
          spots: [SLIME[1], SLIME[3]],
          ink: INK,
          seed: 1162,
          tiles: 1,
        }),
      ),
      cauldron: tall(2, 1, framesOf(4, drawCauldron), { frameMs: 190 }),
      drum: tall(1, 1, framesOf(4, drawLeakyDrum), { frameMs: 240 }),
      deadTree: tall(1, 1, drawDeadTree({ bark: BARK, ink: INK, seed: 1163 })),
      roots: tall(1, 1, drawJoined(ROOTS), { joins: [] }),
      puddle: flat(2, 1, framesOf(3, drawPuddle), { frameMs: 420 }),
      bones: flat(1, 1, drawBones()),
      reeds: flat(
        1,
        1,
        framesOf(4, (frame) =>
          drawBlades(frame, {
            colors: [LEAF[2], LEAF[4], LEAF[5]],
            seed: 1164,
            tall: 9,
            count: 8,
            tips: [PLANK[2], BARK[3]],
          }),
        ),
        { frameMs: 380 },
      ),
      boardwalk: flat(3, 3, drawBoardwalk(), { spansHazard: true, drop: 3 }),
      moss: onWall(2, 1, framesOf(4, drawMoss), { frameMs: 420, drop: 8 }),
    },
  });
}
