import { createCanvas, fillEllipse, fillRect, line, outline } from '../capsuleArt/pixelCanvas.js';
import { eachPixel, hash, toneAt } from './brush.js';
import { composeBiome, flat, framesOf, onWall, tall } from './kit/biome.js';
import { FLAME_FRAMES, drawWallTorch, paintGlow } from './kit/fire.js';
import { drawNaturalFrame, strataFace } from './kit/frames.js';
import { CRACKS, PEBBLES, drawSoil } from './kit/ground.js';
import { drawJoined } from './kit/joined.js';
import { LIQUID_FRAMES, drawChasm } from './kit/liquid.js';
import { castShadow, drawBoulder, drawSpikes, paintRock } from './kit/rock.js';

const INK = 0x1a1417;
const EARTH = [0x6f5d4e, 0x7d6a58, 0x8b7764, 0x9b8772, 0xb3a088];
const GRAVEL = [0x4a3b36, 0x574741, 0x65544c, 0x756359, 0x8f7b6d];
const ROCK = [0x332a2b, 0x4a3d3b, 0x65544d, 0x847064, 0xa89380, 0xccb9a0];
const PIT = [0x0b080b, 0x130e12, 0x1c151a, 0x271d22];
const WOOD = [0x3a261b, 0x5a3c29, 0x7c563a, 0x9f7550, 0xc29a70];
const METAL = [0x3b3f47, 0x666c76, 0x949ca5, 0xc6ccd0, 0xeef1f0];
const GEM = [0x1d5c74, 0x2b8ca0, 0x4cc0c6, 0x92e8df, 0xe6fff8];
const AMETHYST = [0x40266a, 0x633f97, 0x8d62c4, 0xbd96e6, 0xefdcff];
const GOLD = [0x8a5a18, 0xc78a24, 0xf0bb42, 0xffe48c];
const RAIL_SHAPES = 16;

function gemCluster(ramp) {
  return drawSpikes(
    [
      { x: 18, base: 36, height: 30, width: 11, lean: 1 },
      { x: 9, base: 37, height: 19, width: 9, lean: -5 },
      { x: 28, base: 38, height: 22, width: 10, lean: 6 },
      { x: 14, base: 39, height: 12, width: 8, lean: -2 },
      { x: 23, base: 39, height: 11, width: 8, lean: 3 },
    ],
    {
      size: { width: 38, height: 42 },
      ramp,
      ink: INK,
      shadow: { lift: 5, reach: 0.44, height: 4 },
    },
  );
}

function drawStalagmites() {
  return drawSpikes(
    [
      { x: 12, base: 38, height: 33, width: 12 },
      { x: 22, base: 39, height: 21, width: 10, lean: 1 },
      { x: 5, base: 39, height: 14, width: 8, lean: -1 },
    ],
    {
      size: { width: 30, height: 43 },
      ramp: ROCK,
      ink: INK,
      grooves: 4,
      shadow: { lift: 4, reach: 0.46, height: 3 },
    },
  );
}

function drawOre() {
  const nuggets = (canvas) =>
    [
      [9, 17],
      [17, 12],
      [22, 21],
      [14, 24],
      [26, 28],
      [12, 31],
    ].forEach(([x, y], index) => {
      if (canvas.alphaAt(x, y) === 0) return;
      const ramp = index % 2 === 0 ? GOLD : GEM.slice(1);
      fillRect(canvas, { x, y, width: 4, height: 3 }, ramp[1]);
      fillRect(canvas, { x, y, width: 3, height: 1 }, ramp[3]);
      canvas.set(x + 3, y + 2, ramp[0]);
    });
  return drawBoulder({ ramp: ROCK, ink: INK, seed: 1001, topping: nuggets }, 2);
}

function drawCart() {
  const canvas = createCanvas(34, 34);
  [
    [8, 10],
    [14, 7],
    [20, 9],
    [25, 11],
    [17, 11],
  ].forEach(([x, y], index) =>
    fillEllipse(canvas, { x, y, radiusX: 4, radiusY: 3 }, (px, py, nx, ny) =>
      canvas.set(px, py, toneAt(index % 2 ? GOLD : GEM, 0.6 - (nx + ny) * 0.3)),
    ),
  );
  for (let row = 0; row < 14; row += 1) {
    const half = 14 - Math.floor(row / 4);
    eachPixel({ x: 17 - half, y: 12 + row, width: half * 2, height: 1 }, (x, y, column) => {
      const rivet = (column % 7 === 3 && row % 9 === 3) || row < 2;
      canvas.set(x, y, rivet ? METAL[3] : toneAt(METAL, 0.56 - (column / (half * 2)) * 0.4));
    });
  }
  [9, 24].forEach((x) =>
    fillEllipse(canvas, { x, y: 27, radiusX: 4 }, (px, py, nx, ny) =>
      canvas.set(px, py, Math.hypot(nx, ny) < 0.4 ? METAL[4] : METAL[1]),
    ),
  );
  outline(canvas, INK);
  return castShadow(canvas, INK, { lift: 3, reach: 0.46, height: 2 });
}

function drawRail(shape) {
  const canvas = createCanvas(16, 16);
  const isUpright = (shape & 5) !== 0 && (shape & 10) === 0;
  const isBend = (shape & 5) !== 0 && (shape & 10) !== 0;
  if (isBend) {
    const cx = shape & 2 ? 16 : 0;
    const cy = shape & 4 ? 16 : 0;
    eachPixel({ width: 16, height: 16 }, (x, y) => {
      const reach = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      const angle = Math.atan2(Math.abs(y + 0.5 - cy), Math.abs(x + 0.5 - cx));
      const isTie = reach > 1.5 && reach < 14.5 && Math.floor(angle * 6.4) % 2 === 0;
      if (Math.abs(reach - 4) < 0.9 || Math.abs(reach - 12) < 0.9) canvas.set(x, y, METAL[2]);
      else if (isTie) canvas.set(x, y, WOOD[1]);
    });
    return canvas;
  }
  const put = (x, y, color) => (isUpright ? canvas.set(y, x, color) : canvas.set(x, y, color));
  for (let along = 0; along < 16; along += 1) {
    if (along % 6 < 3) for (let y = 1; y < 15; y += 1) put(along, y, WOOD[along % 6 === 0 ? 3 : 1]);
  }
  for (let along = 0; along < 16; along += 1) {
    [3, 11].forEach((y) => {
      put(along, y, METAL[3]);
      put(along, y + 1, METAL[1]);
    });
  }
  return canvas;
}

function drawMineProp(frame) {
  const canvas = createCanvas(56, 48);
  [6, 44].forEach((x) =>
    eachPixel({ x, y: 10, width: 6, height: 33 }, (px, py, column) =>
      canvas.set(
        px,
        py,
        toneAt(WOOD, 0.8 - column * 0.12 - (hash(px, py >> 2, 1011) > 0.8 ? 0.2 : 0)),
      ),
    ),
  );
  eachPixel({ x: 2, y: 5, width: 52, height: 7 }, (x, y, column, row) =>
    canvas.set(x, y, toneAt(WOOD, 0.85 - row * 0.1 - (hash(x >> 2, y, 1012) > 0.8 ? 0.2 : 0))),
  );
  [
    [12, 20, 18, 12],
    [43, 20, 37, 12],
  ].forEach(([x, y, tx, ty]) =>
    [0, 1, 2].forEach((side) => line(canvas, { x, y: y + side }, { x: tx, y: ty + side }, WOOD[2])),
  );
  fillRect(canvas, { x: 27, y: 12, width: 1, height: 4 }, METAL[1]);
  fillRect(canvas, { x: 24, y: 16, width: 8, height: 9 }, METAL[1]);
  fillRect(canvas, { x: 25, y: 18, width: 6, height: 5 }, GOLD[frame % 2 === 0 ? 3 : 2]);
  outline(canvas, INK);
  paintGlow(canvas, { x: 28, y: 20, radius: 16 }, { color: GOLD[2], frame });
  return canvas;
}

function drawGlowshrooms(frame) {
  const canvas = createCanvas(20, 20);
  const shine = frame % 2 === 0 ? 3 : 4;
  [
    [5, 9, 3],
    [12, 6, 4],
    [15, 13, 2],
  ].forEach(([x, y, radius]) => {
    fillRect(canvas, { x, y, width: 2, height: 18 - y }, GEM[4]);
    fillEllipse(
      canvas,
      { x, y, radiusX: radius, radiusY: Math.ceil(radius * 0.6) },
      (px, py, nx, ny) => canvas.set(px, py, ny < -0.2 ? GEM[shine] : GEM[2]),
    );
  });
  outline(canvas, INK);
  paintGlow(canvas, { x: 10, y: 10, radius: 9 }, { color: GEM[3], frame, alpha: 20 });
  return canvas;
}

function drawVein() {
  const canvas = createCanvas(32, 16);
  for (let index = 0; index < 9; index += 1) {
    const x = 1 + index * 3.4;
    const y = 7 + Math.sin(index * 1.3) * 4;
    const ramp = index % 3 === 0 ? AMETHYST : GEM;
    fillRect(canvas, { x: Math.round(x), y: Math.round(y), width: 3, height: 3 }, ramp[2]);
    canvas.set(x, y, ramp[4]);
    canvas.set(x + 2, y + 2, ramp[0]);
  }
  return canvas;
}

function drawPlankBridge() {
  const canvas = createCanvas(48, 56);
  eachPixel({ x: 2, y: 1, width: 44, height: 51 }, (x, y, column, row) => {
    const seam = row % 9 === 8;
    const nail = row % 9 === 4 && (column === 3 || column === 40);
    const own = (hash(Math.floor(row / 9), 0, 1021) - 0.5) * 0.3;
    const grain = hash(x >> 2, y, 1022) > 0.82 ? -0.2 : 0;
    canvas.set(x, y, seam ? INK : nail ? METAL[3] : toneAt(WOOD, 0.58 + own + grain));
  });
  return outline(canvas, INK);
}

function drawRubble() {
  const canvas = createCanvas(16, 16);
  const clumps = [
    { x: 5, y: 10, radius: 4.6 },
    { x: 11, y: 10, radius: 4.6, front: 0.1 },
    { x: 8, y: 5.6, radius: 4.4, front: 0.2 },
  ];
  paintRock(canvas, clumps, { ramp: ROCK.slice(1), seed: 1031 });
  return outline(canvas, INK);
}

const RIDGE = {
  rise: 11,
  ink: INK,
  lit: ROCK[5],
  lip: ROCK[1],
  top: (x, y) => ROCK[hash(x >> 1, y >> 1, 1041) > 0.55 ? 3 : 2],
  face: (x, row) => ROCK[hash(x >> 2, row >> 2, 1042) > 0.55 ? 2 : 1],
};

export function drawCave() {
  const floor = drawSoil({
    ramp: EARTH.slice(0, 4),
    seed: 1051,
    details: [
      { count: 9, shapes: CRACKS, colors: { d: GRAVEL[0] } },
      { count: 12, shapes: PEBBLES, colors: { h: EARTH[4], m: GRAVEL[4], d: GRAVEL[0] } },
    ],
  });
  const path = drawSoil({
    ramp: GRAVEL,
    seed: 1052,
    contrast: 0.8,
    speckle: 0.94,
    details: [{ count: 16, shapes: PEBBLES, colors: { h: EARTH[3], m: GRAVEL[3], d: ROCK[0] } }],
  });
  const wall = createCanvas(16, 16);
  paintRock(wall, [{ x: 8, y: 8, radius: 16 }], { ramp: ROCK, seed: 1053 });
  return composeBiome({
    id: 'cave',
    edges: 'organic',
    floor,
    path,
    wall,
    passage: [INK, ROCK[0], ROCK[1], GRAVEL[0]],
    gate: { ramp: WOOD, band: METAL.slice(1), ink: INK },
    breakable: drawRubble(),
    frame: drawNaturalFrame({
      ink: INK,
      seed: 1054,
      post: WOOD,
      rim: { step: 15, size: 14 },
      paintFace: strataFace({ ramp: ROCK.slice(0, 5), ink: INK, seed: 1055, layer: 6 }),
      paintMass: (canvas, clumps) => paintRock(canvas, clumps, { ramp: ROCK, seed: 1056 }),
    }),
    hazard: {
      frameMs: 260,
      bank: 7,
      frames: framesOf(LIQUID_FRAMES, (frame) =>
        drawChasm(frame, { ramp: PIT, mist: 0x33262b, glow: [GEM[1], GEM[3]] }),
      ),
    },
    props: {
      gems: tall(2, 1, gemCluster(GEM)),
      amethyst: tall(2, 1, gemCluster(AMETHYST)),
      stalagmites: tall(1, 1, drawStalagmites()),
      ore: tall(2, 2, drawOre()),
      rock: tall(1, 1, drawBoulder({ ramp: ROCK, ink: INK, seed: 1061 })),
      bigRock: tall(2, 2, drawBoulder({ ramp: ROCK, ink: INK, seed: 1062 }, 2)),
      cart: tall(2, 1, drawCart()),
      mineProp: tall(3, 1, framesOf(2, drawMineProp), { frameMs: 480 }),
      ridge: tall(1, 1, drawJoined(RIDGE), { joins: [] }),
      rail: flat(1, 1, framesOf(RAIL_SHAPES, drawRail), { joins: ['cart'] }),
      glowshrooms: flat(1, 1, framesOf(2, drawGlowshrooms), { frameMs: 620 }),
      plankBridge: flat(3, 3, drawPlankBridge(), { spansHazard: true, drop: 4 }),
      vein: onWall(2, 1, drawVein()),
      torch: onWall(
        1,
        1,
        framesOf(FLAME_FRAMES, (frame) => drawWallTorch(frame, { metal: METAL, ink: INK })),
        {
          frameMs: 120,
          drop: 8,
        },
      ),
    },
  });
}
