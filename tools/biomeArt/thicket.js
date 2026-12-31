import { createCanvas, fillEllipse, fillRect, line, outline } from '../capsuleArt/pixelCanvas.js';
import { eachPixel, hash, toneAt } from './brush.js';
import { paintFoliage } from './foliage.js';
import { composeBiome, flat, framesOf, onWall, tall } from './kit/biome.js';
import { SWAY, drawBlades, drawBlossoms, drawToadstool } from './kit/flora.js';
import { drawNaturalFrame, trunkFace } from './kit/frames.js';
import { TUFTS, drawSoil } from './kit/ground.js';
import { drawJoined } from './kit/joined.js';
import { LIQUID_FRAMES, drawWaves } from './kit/liquid.js';
import { castShadow } from './kit/rock.js';
import { paintOrb } from './kit/stone.js';

const INK = 0x1c2413;
const MOSS = [0x5d7a2a, 0x6b8930, 0x7b9a37, 0x8fae42, 0xb1cc58];
const LITTER = [0x7a5a2c, 0x8b6935, 0x9c7a3f, 0xb08f4e, 0xc9ab67];
const LEAF = [0x22401a, 0x335c21, 0x4a7a29, 0x6b9c35, 0x9cc34a, 0xd3e878];
const BARK = [0x33241a, 0x513826, 0x725236, 0x95714c, 0xb8956a];
const HONEY = [0x8a4d0e, 0xc27a14, 0xeda323, 0xffcb4b, 0xfff0a4];
const SILK = [0xb7c3b4, 0xdfe8da, 0xffffff];
const POND = [0x1f5a52, 0x2a7264, 0x3a8b74, 0x5dab8a, 0xa8d8ae, 0xeafbe0];
const CAP = [0x9a3a1c, 0xc7552a, 0xe67b3a, 0xf7a65c, 0xffd69a];
const STEM = [0x9b8a68, 0xc6b68e, 0xe7dbb6, 0xfaf4dc];
const PETAL = [0x7b2a6a, 0xb03f8c, 0xd969ae, 0xf3a2cd, 0xffdcee];
const METAL = [0x5d4a1c, 0xb0862a, 0xf0cf62];

function isCellEdge(x, y, size) {
  const row = Math.floor(y / (size * 0.75));
  const shifted = x + (row % 2) * (size / 2);
  const dx = Math.abs((((shifted % size) + size) % size) - size / 2);
  const dy = Math.abs(y - (row + 0.5) * size * 0.75);
  return dx + dy * 0.6 > size * 0.46;
}

function drawHive(frame) {
  const canvas = createCanvas(46, 56);
  fillEllipse(canvas, { x: 22, y: 27, radiusX: 18, radiusY: 23 }, (x, y, nx, ny) => {
    const layer = Math.floor((y + 3) / 7);
    const seam = (y + 3) % 7 === 6 ? -0.3 : (y + 3) % 7 === 0 ? 0.16 : 0;
    const swell = 1 - ((layer % 2) * 1.6) / 18;
    if (Math.abs(nx) > swell * Math.sqrt(Math.max(0, 1 - ny * ny))) return;
    canvas.set(x, y, toneAt(HONEY, 0.62 - nx * 0.3 - ny * 0.18 + seam));
  });
  fillEllipse(canvas, { x: 22, y: 35, radiusX: 6, radiusY: 5 }, (x, y) =>
    canvas.set(x, y, BARK[0]),
  );
  fillEllipse(canvas, { x: 22, y: 36, radiusX: 4, radiusY: 3 }, (x, y) => canvas.set(x, y, INK));
  const drip = 3 + frame * 2;
  [12, 31].forEach((x, index) => {
    const long = index === 0 ? drip : 9 - drip / 2;
    fillRect(canvas, { x, y: 44, width: 3, height: Math.round(long) }, HONEY[3]);
    fillRect(canvas, { x, y: 44, width: 1, height: Math.round(long) }, HONEY[4]);
  });
  outline(canvas, INK);
  castShadow(canvas, INK, { lift: 5, reach: 0.42, height: 4 });
  for (let bee = 0; bee < 3; bee += 1) {
    const angle = (frame / 4 + bee / 3) * Math.PI * 2;
    const x = 22 + Math.cos(angle) * 20;
    const y = 24 + Math.sin(angle) * 13;
    fillRect(canvas, { x: Math.round(x), y: Math.round(y), width: 3, height: 2 }, HONEY[3]);
    canvas.set(x + 1, y, INK);
    canvas.set(x + 1, y - 1, SILK[2]);
  }
  return canvas;
}

function drawCocoon(frame) {
  const canvas = createCanvas(26, 46);
  const pulse = frame % 2;
  line(canvas, { x: 12, y: 0 }, { x: 12, y: 8 }, SILK[0]);
  fillEllipse(canvas, { x: 12, y: 24, radiusX: 8 + pulse, radiusY: 16 }, (x, y, nx, ny) => {
    const thread = Math.sin(y * 0.9 + nx * 3) > 0.55 ? -0.24 : 0;
    canvas.set(x, y, toneAt([MOSS[2], ...SILK], 0.72 - nx * 0.35 - ny * 0.14 + thread));
  });
  fillEllipse(canvas, { x: 12, y: 25, radiusX: 3, radiusY: 6 }, (x, y) =>
    canvas.set(x, y, pulse ? LEAF[5] : LEAF[4]),
  );
  outline(canvas, INK);
  return castShadow(canvas, INK, { lift: 4, reach: 0.4, height: 3 });
}

function drawLog() {
  const canvas = createCanvas(54, 32);
  eachPixel({ x: 5, y: 6, width: 38, height: 20 }, (x, y, column, row) => {
    const groove = hash(x >> 3, y, 1201) > 0.72 ? -0.2 : 0;
    const mossy = row < 5 && hash(x >> 2, row >> 1, 1202) > 0.35;
    canvas.set(x, y, mossy ? LEAF[row < 2 ? 4 : 3] : toneAt(BARK, 0.76 - row * 0.03 + groove));
  });
  fillEllipse(canvas, { x: 43, y: 16, radiusX: 7, radiusY: 10 }, (x, y, nx, ny) =>
    canvas.set(x, y, Math.hypot(nx, ny) > 0.72 ? BARK[4] : INK),
  );
  fillEllipse(canvas, { x: 5, y: 16, radiusX: 3, radiusY: 10 }, (x, y) =>
    canvas.set(x, y, BARK[1]),
  );
  [40, 45].forEach((x) => fillRect(canvas, { x, y: 14, width: 2, height: 2 }, HONEY[4]));
  outline(canvas, INK);
  return castShadow(canvas, INK, { lift: 4, reach: 0.47, height: 3 });
}

function drawGiantFlower(frame) {
  const canvas = createCanvas(46, 54);
  const sway = SWAY[frame] * 0.7;
  for (let step = 0; step < 26; step += 1) {
    const x = 22 + Math.sin(step / 9) * 2 + (step / 26) * sway;
    fillRect(canvas, { x: Math.round(x), y: 48 - step, width: 3, height: 1 }, LEAF[2]);
    canvas.set(x, 48 - step, LEAF[4]);
  }
  [-1, 1].forEach((side) =>
    fillEllipse(canvas, { x: 23 + side * 9, y: 42, radiusX: 8, radiusY: 3 }, (x, y, nx, ny) =>
      canvas.set(x, y, LEAF[ny < 0 ? 4 : 2]),
    ),
  );
  for (let petal = 0; petal < 7; petal += 1) {
    const angle = (petal / 7) * Math.PI * 2 - Math.PI / 2;
    const at = { x: 22 + sway + Math.cos(angle) * 10, y: 17 + Math.sin(angle) * 9 };
    fillEllipse(
      canvas,
      { x: Math.round(at.x), y: Math.round(at.y), radiusX: 6, radiusY: 6 },
      (x, y, nx, ny) =>
        canvas.set(x, y, toneAt(PETAL, 0.6 - (nx + ny) * 0.22 - (petal % 2) * 0.14)),
    );
  }
  paintOrb(canvas, { x: Math.round(22 + sway), y: 17, radius: 6 }, HONEY);
  outline(canvas, INK);
  return castShadow(canvas, INK, { lift: 4, reach: 0.4, height: 4 });
}

function drawWeb(size) {
  const canvas = createCanvas(size.width, size.height);
  const middle = { x: size.width / 2, y: size.height * 0.45 };
  const spokes = 9;
  const ends = Array.from({ length: spokes }, (unused, index) => {
    const angle = (index / spokes) * Math.PI * 2 + 0.2;
    return {
      x: middle.x + Math.cos(angle) * size.width * 0.48,
      y: middle.y + Math.sin(angle) * size.height * 0.46,
    };
  });
  ends.forEach((end, index) => {
    line(canvas, middle, end, SILK[1], 220);
    const next = ends[(index + 1) % spokes];
    [0.3, 0.55, 0.82].forEach((share) =>
      line(
        canvas,
        { x: middle.x + (end.x - middle.x) * share, y: middle.y + (end.y - middle.y) * share },
        { x: middle.x + (next.x - middle.x) * share, y: middle.y + (next.y - middle.y) * share },
        SILK[0],
        200,
      ),
    );
  });
  return canvas;
}

function drawLarvaPod() {
  const canvas = createCanvas(16, 16);
  fillEllipse(canvas, { x: 8, y: 8, radiusX: 6, radiusY: 6 }, (x, y, nx, ny) => {
    const edge = isCellEdge(x, y, 6);
    canvas.set(x, y, edge ? HONEY[0] : toneAt(HONEY, 0.72 - (nx + ny) * 0.24));
  });
  return outline(canvas, INK);
}

function drawHexFloor() {
  const canvas = createCanvas(48, 48);
  fillEllipse(canvas, { x: 23, y: 23, radiusX: 23 }, (x, y, nx, ny) => {
    const reach = Math.hypot(nx, ny) + (hash(x >> 3, y >> 3, 1211) - 0.5) * 0.25;
    if (reach > 0.95) return;
    const cell = isCellEdge(x, y, 12);
    const filled = hash(
      Math.floor((x + (Math.floor(y / 9) % 2) * 6) / 12),
      Math.floor(y / 9),
      1212,
    );
    canvas.set(x, y, cell ? HONEY[1] : HONEY[filled > 0.55 ? 3 : 2]);
  });
  return canvas;
}

function drawLogBridge() {
  const canvas = createCanvas(48, 56);
  [0, 1, 2, 3, 4].forEach((index) =>
    eachPixel({ x: 1, y: 1 + index * 10, width: 46, height: 10 }, (x, y, column, row) => {
      const groove = hash(x >> 3, y, 1221) > 0.78 ? -0.2 : 0;
      const light = 0.85 - row * 0.09 + groove;
      canvas.set(x, y, row === 9 ? INK : column < 3 ? BARK[4] : toneAt(BARK, light));
    }),
  );
  return outline(canvas, INK);
}

function drawBranchLeaves(frame) {
  const canvas = createCanvas(32, 22);
  for (let x = 0; x < 32; x += 1) canvas.set(x, 3 + Math.sin(x / 6) * 2, BARK[1]);
  for (let leaf = 0; leaf < 9; leaf += 1) {
    const x = 1 + leaf * 3.5;
    const y = 5 + Math.sin(x / 6) * 2;
    const sway = SWAY[(frame + leaf) % 4];
    line(canvas, { x, y }, { x: x + sway, y: y + 7 }, LEAF[3 + (leaf % 3)]);
    line(canvas, { x: x + 1, y }, { x: x + 1 + sway, y: y + 6 }, LEAF[2 + (leaf % 3)]);
  }
  return canvas;
}

const BRAMBLE = {
  rise: 9,
  ink: INK,
  lit: LEAF[5],
  lip: LEAF[1],
  top: (x, y) =>
    hash(x, y, 1231) > 0.95 ? PETAL[3] : LEAF[hash(x >> 1, y >> 1, 1232) > 0.5 ? 4 : 3],
  face: (x, row) => ((x + row) % 5 === 0 ? BARK[3] : LEAF[row > 5 ? 0 : 1]),
};

export function drawThicketBiome() {
  const floor = drawSoil({
    ramp: MOSS.slice(0, 4),
    seed: 1241,
    details: [
      { count: 16, shapes: TUFTS, colors: { h: MOSS[4], m: LEAF[4], d: LEAF[1] } },
      { count: 12, shapes: [['hm.', '.md']], colors: { h: LITTER[4], m: LITTER[3], d: LITTER[1] } },
    ],
  });
  const path = drawSoil({
    ramp: LITTER,
    seed: 1242,
    contrast: 0.7,
    details: [
      {
        count: 18,
        shapes: [
          ['hm.', '.md'],
          ['.h', 'm.'],
        ],
        colors: { h: LITTER[4], m: CAP[2], d: LITTER[0] },
      },
    ],
  });
  const wall = createCanvas(16, 16);
  paintFoliage(wall, [{ x: 8, y: 8, radius: 18 }], { ramp: LEAF, seed: 1243 });
  return composeBiome({
    id: 'thicket',
    edges: 'organic',
    floor,
    path,
    wall,
    passage: [INK, LEAF[0], BARK[1], LITTER[0]],
    gate: { ramp: BARK, band: METAL, ink: INK },
    breakable: drawLarvaPod(),
    frame: drawNaturalFrame({
      ink: INK,
      seed: 1244,
      post: BARK,
      rim: { step: 10, size: 10 },
      paintFace: trunkFace({ ramp: BARK, ink: LEAF[0], seed: 1245, spacing: 12, girth: 5 }),
      paintMass: (canvas, clumps) => paintFoliage(canvas, clumps, { ramp: LEAF, seed: 1246 }),
    }),
    hazard: {
      frameMs: 190,
      bank: 3,
      foam: POND[5],
      frames: framesOf(LIQUID_FRAMES, (frame) => drawWaves(frame, { ramp: POND, seed: 59 })),
    },
    props: {
      hive: tall(2, 2, framesOf(4, drawHive), { frameMs: 200 }),
      cocoon: tall(1, 1, framesOf(2, drawCocoon), { frameMs: 700 }),
      log: tall(3, 1, drawLog()),
      giantFlower: tall(2, 1, framesOf(4, drawGiantFlower), { frameMs: 440 }),
      toadstool: tall(
        2,
        2,
        framesOf(4, (frame) =>
          drawToadstool(frame, {
            cap: CAP,
            stem: STEM,
            spots: [STEM[1], STEM[3]],
            ink: INK,
            seed: 1251,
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
          spots: [STEM[1], STEM[3]],
          ink: INK,
          seed: 1252,
          tiles: 1,
        }),
      ),
      bramble: tall(1, 1, drawJoined(BRAMBLE), { joins: [] }),
      hexFloor: flat(3, 3, drawHexFloor()),
      webFloor: flat(3, 3, drawWeb({ width: 52, height: 50 })),
      flowers: flat(
        1,
        1,
        framesOf(2, (frame) =>
          drawBlossoms(frame, {
            petals: [PETAL[2], PETAL[3], HONEY[3]],
            heart: HONEY[4],
            stem: [LEAF[2], LEAF[4]],
            seed: 7,
          }),
        ),
        { frameMs: 640 },
      ),
      tallGrass: flat(
        1,
        1,
        framesOf(4, (frame) =>
          drawBlades(frame, { colors: [LEAF[1], LEAF[3], LEAF[5]], seed: 1253 }),
        ),
        { frameMs: 380 },
      ),
      logBridge: flat(3, 3, drawLogBridge(), { spansHazard: true, drop: 4 }),
      web: onWall(2, 1, drawWeb({ width: 32, height: 24 }), { drop: 6 }),
      leaves: onWall(2, 1, framesOf(4, drawBranchLeaves), { frameMs: 420, drop: 6 }),
    },
  });
}
