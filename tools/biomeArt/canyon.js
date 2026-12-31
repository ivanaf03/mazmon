import { createCanvas, fillEllipse, fillRect, line, outline } from '../capsuleArt/pixelCanvas.js';
import { eachPixel, hash, toneAt } from './brush.js';
import { composeBiome, flat, framesOf, onWall, tall } from './kit/biome.js';
import { SWAY, drawBlades } from './kit/flora.js';
import { drawNaturalFrame, strataFace } from './kit/frames.js';
import { CRACKS, PEBBLES, drawFlagstones, drawSoil } from './kit/ground.js';
import { drawJoined } from './kit/joined.js';
import { LIQUID_FRAMES, drawChasm } from './kit/liquid.js';
import { castShadow, drawBoulder, paintRock } from './kit/rock.js';
import { drawUrn } from './kit/stone.js';

const INK = 0x3a1a16;
const DUST = [0xc97f48, 0xd68f55, 0xe19f63, 0xebb276, 0xf5ca92];
const SLATE = [0x9a5534, 0xb0683f, 0xc57d4d, 0xd89461, 0xecb380];
const ROCK = [0x6b2e22, 0x8c4129, 0xb05a35, 0xcf7a48, 0xe9a468, 0xf8cb93];
const CACTUS = [0x1f4a35, 0x2d6a42, 0x45894c, 0x6ba95a, 0xa3cc7a];
const BONE = [0x9c8464, 0xc6af8a, 0xe6d6b4, 0xfaf1da];
const PIT = [0x1c0c0f, 0x2a1214, 0x3a1a18, 0x4d251d];
const WOOD = [0x47291c, 0x6b412a, 0x8f5d3a, 0xb37f50, 0xd3a572];
const METAL = [0x5a4a42, 0x8b7a6c, 0xc9b8a2];
const CLAY = [0x7b3a22, 0xa3522c, 0xc76f3c, 0xe39559, 0xf6bf86];
const TURQUOISE = 0x3fa8a0;

function paintLobe(canvas, { x, top, bottom, half }) {
  for (let y = top; y < bottom; y += 1) {
    const round = Math.min(1, Math.sqrt(Math.min(1, (y - top + 1) / half)));
    for (let dx = -half * round; dx <= half * round; dx += 1) {
      const rib = Math.round(dx + 20) % 3 === 0 ? -0.2 : 0;
      canvas.set(x + dx, y, toneAt(CACTUS, 0.62 - (dx / half) * 0.36 + rib));
    }
  }
}

function drawCactus() {
  const canvas = createCanvas(34, 44);
  paintLobe(canvas, { x: 16, top: 4, bottom: 40, half: 5 });
  paintLobe(canvas, { x: 6, top: 14, bottom: 25, half: 3 });
  paintLobe(canvas, { x: 27, top: 10, bottom: 22, half: 3 });
  fillRect(canvas, { x: 6, y: 23, width: 8, height: 4 }, CACTUS[2]);
  fillRect(canvas, { x: 19, y: 19, width: 9, height: 4 }, CACTUS[1]);
  [
    [10, 9],
    [22, 14],
    [14, 27],
    [19, 33],
    [4, 18],
  ].forEach(([x, y]) => canvas.set(x, y, BONE[3]));
  fillEllipse(canvas, { x: 16, y: 3, radiusX: 2 }, (x, y) => canvas.set(x, y, 0xf06a8a));
  canvas.set(27, 9, 0xf06a8a);
  outline(canvas, INK);
  return castShadow(canvas, INK, { lift: 4, reach: 0.38, height: 3 });
}

function drawHoodoo() {
  const canvas = createCanvas(46, 66);
  eachPixel({ width: 46, height: 60 }, (x, y) => {
    const waist = Math.sin((y / 60) * Math.PI * 1.15 + 0.5);
    const cap = y < 18 ? 17 - Math.abs(y - 9) * 0.4 : 0;
    const wobble = (hash(y >> 2, 0, 901) - 0.5) * 3;
    const half = Math.max(cap, 15 - waist * 7 + wobble);
    const dx = x - 22.5;
    if (y < 2 || Math.abs(dx) > half) return;
    const band = (hash((y + Math.round(dx * 0.1)) >> 2, 1, 902) - 0.5) * 0.36;
    const under = y > 16 && y < 22 ? -0.3 : 0;
    canvas.set(x, y, toneAt(ROCK, 0.6 - (dx / half) * 0.3 + band + under));
  });
  outline(canvas, INK);
  return castShadow(canvas, INK, { lift: 6, reach: 0.44, height: 5 });
}

function drawArch() {
  const canvas = createCanvas(86, 66);
  eachPixel({ width: 86, height: 60 }, (x, y) => {
    const dx = (x - 42.5) / 40;
    const dy = (y - 58) / 54;
    const outer = Math.hypot(dx, dy) + (hash(x >> 3, y >> 3, 911) - 0.5) * 0.08;
    const inner = Math.hypot(dx / 0.56, dy / 0.62);
    if (outer > 1 || inner < 1) return;
    const band = (hash((y + Math.round(Math.sin(x / 9) * 2)) >> 2, 2, 912) - 0.5) * 0.36;
    canvas.set(x, y, toneAt(ROCK, 0.62 - dx * 0.22 - (1 - outer < 0.08 ? -0.15 : 0.08) + band));
  });
  outline(canvas, INK);
  return castShadow(canvas, INK, { lift: 6, reach: 0.48, height: 4 });
}

function drawRibs() {
  const canvas = createCanvas(56, 36);
  for (let x = 4; x < 52; x += 1) {
    const y = 26 - Math.sin((x / 56) * Math.PI) * 4;
    fillRect(canvas, { x, y: Math.round(y), width: 1, height: 3 }, BONE[x % 5 === 0 ? 0 : 2]);
  }
  [12, 20, 28, 36].forEach((x, index) => {
    const tall = [15, 20, 19, 14][index];
    for (let step = 0; step < tall; step += 1) {
      const px = x + Math.sin((step / tall) * Math.PI) * 5;
      canvas.set(px, 25 - step, BONE[3]);
      canvas.set(px + 1, 25 - step, BONE[2]);
      canvas.set(px + 2, 25 - step, BONE[0]);
    }
  });
  fillEllipse(canvas, { x: 48, y: 24, radiusX: 6, radiusY: 5 }, (x, y, nx, ny) =>
    canvas.set(x, y, toneAt(BONE, 0.7 - nx * 0.2 - ny * 0.3)),
  );
  fillRect(canvas, { x: 48, y: 23, width: 2, height: 2 }, INK);
  outline(canvas, INK);
  return castShadow(canvas, INK, { lift: 5, reach: 0.47, height: 3 });
}

function drawTumbleweed(frame) {
  const canvas = createCanvas(22, 22);
  const turn = (frame / 4) * Math.PI * 0.5;
  for (let ring = 0; ring < 9; ring += 1) {
    const angle = turn + (ring / 9) * Math.PI;
    for (let step = 0; step < 40; step += 1) {
      const at = (step / 40) * Math.PI * 2;
      const x = Math.cos(at) * 8;
      const y = Math.sin(at) * (2 + ring * 0.7);
      canvas.set(
        10 + x * Math.cos(angle) - y * Math.sin(angle),
        11 + x * Math.sin(angle) + y * Math.cos(angle),
        WOOD[2 + (ring % 3)],
      );
    }
  }
  return castShadow(canvas, INK, { lift: 3, reach: 0.4, height: 2 });
}

function drawBurrow() {
  const canvas = createCanvas(34, 24);
  fillEllipse(canvas, { x: 16, y: 13, radiusX: 15, radiusY: 9 }, (x, y, nx, ny) =>
    canvas.set(x, y, toneAt(DUST, 0.6 - ny * 0.35 - nx * 0.15 + (hash(x, y, 921) - 0.5) * 0.3)),
  );
  fillEllipse(canvas, { x: 16, y: 13, radiusX: 9, radiusY: 5 }, (x, y, nx, ny) =>
    canvas.set(x, y, ny < -0.4 ? PIT[3] : PIT[1]),
  );
  return canvas;
}

function drawRopeBridge() {
  const canvas = createCanvas(48, 56);
  eachPixel({ x: 4, y: 1, width: 40, height: 52 }, (x, y, column, row) => {
    if (row % 7 > 4) return;
    const grain = hash(x >> 2, y, 931) > 0.8 ? -0.2 : 0;
    const own = (hash(Math.floor(row / 7), 0, 932) - 0.5) * 0.3;
    canvas.set(x, y, toneAt(WOOD, 0.62 + own + grain + (row % 7 === 0 ? 0.2 : 0)));
  });
  outline(canvas, INK);
  [2, 45].forEach((x) =>
    eachPixel({ x: x - 1, y: 0, width: 3, height: 54 }, (px, py) =>
      canvas.set(px, py, (px + py) % 3 === 0 ? WOOD[1] : WOOD[4]),
    ),
  );
  return canvas;
}

function drawMural() {
  const canvas = createCanvas(32, 14);
  const paintings = [
    [3, 4, 3, 10],
    [1, 7, 5, 7],
    [3, 10, 1, 13],
    [3, 10, 5, 13],
    [12, 9, 20, 9],
    [13, 9, 13, 13],
    [19, 9, 19, 13],
    [20, 9, 23, 5],
    [23, 5, 25, 7],
  ];
  paintings.forEach(([x, y, tx, ty]) => line(canvas, { x, y }, { x: tx, y: ty }, BONE[2]));
  fillEllipse(canvas, { x: 3, y: 2, radiusX: 1 }, (x, y) => canvas.set(x, y, BONE[2]));
  fillEllipse(canvas, { x: 29, y: 3, radiusX: 2 }, (x, y) => canvas.set(x, y, TURQUOISE));
  return canvas;
}

const ADOBE = {
  rise: 11,
  ink: INK,
  lit: ROCK[5],
  lip: ROCK[2],
  top: (x, y) => ROCK[hash(x >> 1, y >> 1, 941) > 0.6 ? 4 : 3],
  face: (x, row) => (row === 3 && x % 4 < 2 ? TURQUOISE : ROCK[row > 7 ? 1 : 2]),
};

export function drawCanyon() {
  const floor = drawSoil({
    ramp: DUST.slice(0, 4),
    seed: 951,
    details: [
      { count: 7, shapes: CRACKS, colors: { d: SLATE[1] } },
      { count: 9, shapes: PEBBLES, colors: { h: DUST[4], m: SLATE[3], d: SLATE[0] } },
    ],
  });
  const wall = createCanvas(16, 16);
  paintRock(wall, [{ x: 8, y: 8, radius: 16 }], { ramp: ROCK, seed: 952 });
  return composeBiome({
    id: 'canyon',
    edges: 'organic',
    floor,
    path: drawFlagstones({ ramp: SLATE, joint: ROCK[1], seed: 953 }),
    wall,
    passage: [INK, ROCK[0], ROCK[1], SLATE[0]],
    gate: { ramp: WOOD, band: METAL, ink: INK },
    breakable: drawUrn({ ramp: CLAY, ink: INK, band: TURQUOISE }),
    frame: drawNaturalFrame({
      ink: INK,
      seed: 954,
      post: WOOD,
      rim: { step: 15, size: 13 },
      paintFace: strataFace({ ramp: ROCK, ink: INK, seed: 955, layer: 4 }),
      paintMass: (canvas, clumps) => paintRock(canvas, clumps, { ramp: ROCK, seed: 956 }),
    }),
    hazard: {
      frameMs: 260,
      bank: 7,
      frames: framesOf(LIQUID_FRAMES, (frame) => drawChasm(frame, { ramp: PIT, mist: 0x6b3828 })),
    },
    props: {
      hoodoo: tall(2, 2, drawHoodoo()),
      arch: tall(5, 1, drawArch()),
      cactus: tall(1, 1, drawCactus()),
      ribs: tall(3, 1, drawRibs()),
      rock: tall(1, 1, drawBoulder({ ramp: ROCK, ink: INK, seed: 961 })),
      bigRock: tall(2, 2, drawBoulder({ ramp: ROCK, ink: INK, seed: 962 }, 2)),
      adobe: tall(1, 1, drawJoined(ADOBE), { joins: [] }),
      tumbleweed: flat(1, 1, framesOf(4, drawTumbleweed), { frameMs: 180 }),
      burrow: flat(2, 1, drawBurrow()),
      dryGrass: flat(
        1,
        1,
        framesOf(SWAY.length, (frame) =>
          drawBlades(frame, { colors: [SLATE[1], DUST[3], DUST[4]], seed: 963 }),
        ),
        { frameMs: 380 },
      ),
      ropeBridge: flat(3, 3, drawRopeBridge(), { spansHazard: true, drop: 4 }),
      mural: onWall(2, 1, drawMural(), { drop: 0 }),
    },
  });
}
