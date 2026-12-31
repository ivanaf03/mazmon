import { createCanvas, fillEllipse, line, outline } from '../../capsuleArt/pixelCanvas.js';
import { eachPixel, hash, toneAt } from '../brush.js';
import { composeBiome, flat, framesOf, tall } from '../kit/biome.js';
import { drawWallTile, finish } from '../kit/decor.js';
import { paintGlow } from '../kit/fire.js';
import { drawBlades, drawToadstool } from '../kit/flora.js';
import { drawNaturalFrame, strataFace } from '../kit/frames.js';
import { PEBBLES, drawSoil } from '../kit/ground.js';
import { LIQUID_FRAMES, drawWaves } from '../kit/liquid.js';
import { drawBoulder, paintRock } from '../kit/rock.js';

const INK = 0x231512;
const EARTH = [0x6d4330, 0x7f5039, 0x926043, 0xa57250, 0xc19069];
const STRAW = [0x9a7432, 0xb98f41, 0xd5ab54, 0xe9c571, 0xf9e2a0];
const SHELL = [0x6d1c1c, 0x98302a, 0xc24a38, 0xe06d4d, 0xf7a37c];
const CREAM = [0xb79a63, 0xdcc387, 0xf3e2b0, 0xfff7da];
const ROCK = [0x452a26, 0x603d34, 0x7f5445, 0xa1705a, 0xc79a7f];
const BODY = [0xa8871f, 0xd6b32f, 0xf5d855, 0xfff0a0];
const JUICE = [0x6b1f4e, 0x952d64, 0xc24784, 0xe880ab, 0xffd2e2];
const MOSS = [0x3f6a35, 0x5a8c43, 0x82b358];
const LEAF = [0x3a5a2b, 0x55803a, 0x82ab4f];

function drawShellRock(tiles, seed) {
  const size = tiles * 16;
  const canvas = createCanvas(size + 6, size + 8);
  const middle = { x: canvas.width / 2 - 0.5, y: size * 0.56 };
  const radius = { x: size * 0.52, y: size * 0.45 };
  eachPixel({ width: canvas.width, height: canvas.height }, (x, y) => {
    const dx = (x - middle.x) / radius.x;
    const dy = (y - middle.y) / radius.y;
    const reach = Math.hypot(dx, dy);
    if (reach > 1) return;
    const angle = Math.atan2(dy, dx);
    const bump = 0.2 + 0.05 * Math.sin(angle * 7 + seed);
    const holes = [
      [-0.42, -0.28, bump],
      [0.36, -0.36, bump],
      [0.02, 0.24, bump * 1.15],
      [-0.62, 0.36, bump * 0.8],
      [0.64, 0.24, bump * 0.8],
    ];
    const near = Math.min(...holes.map(([hx, hy, half]) => Math.hypot(dx - hx, dy - hy) / half));
    if (near < 0.72) return canvas.set(x, y, near < 0.5 ? INK : SHELL[0]);
    if (near < 1.12) return canvas.set(x, y, CREAM[dx + dy < 0 ? 3 : 1]);
    const grain = (hash(x >> 1, y >> 1, seed) - 0.5) * 0.14;
    canvas.set(x, y, toneAt(SHELL, 0.62 - (dx + dy) * 0.28 + grain - (reach > 0.88 ? 0.15 : 0)));
  });
  return finish(canvas, INK, { height: 2 + tiles * 2 });
}

function drawJuiceJar(frame) {
  const canvas = createCanvas(28, 40);
  const halves = [6, 6, 5, 5, 6, 8, 10, 11, 11, 11, 11, 11, 11, 11, 10, 10, 9, 8, 7];
  halves.forEach((half, row) =>
    eachPixel({ x: 13 - half, y: 15 + row, width: half * 2 + 1, height: 1 }, (x, y, column) => {
      const across = column / (half * 2 + 1);
      const isBand = row > 8 && row < 12;
      canvas.set(x, y, toneAt(isBand ? CREAM : ROCK, 0.85 - across * 0.7));
    }),
  );
  fillEllipse(canvas, { x: 13, y: 15, radiusX: 6, radiusY: 2 }, (x, y, nx) =>
    canvas.set(x, y, JUICE[nx < 0 ? 3 : 2]),
  );
  finish(canvas, INK, { height: 3 });
  [0, 1, 2].forEach((bubble) => {
    const rise = (frame * 2 + bubble * 3) % 8;
    canvas.set(10 + bubble * 3, 13 - rise, JUICE[4], 230 - rise * 20);
  });
  return canvas;
}

function drawBerryPile() {
  const canvas = createCanvas(34, 28);
  [
    [8, 19, JUICE],
    [16, 19, SHELL],
    [25, 19, BODY],
    [12, 13, BODY],
    [20, 13, JUICE],
    [16, 8, SHELL],
  ].forEach(([x, y, ramp]) => {
    fillEllipse(canvas, { x, y, radiusX: 4 }, (px, py, nx, ny) =>
      canvas.set(px, py, toneAt(ramp, 0.6 - (nx + ny) * 0.3)),
    );
    line(canvas, { x, y: y - 4 }, { x: x + 2, y: y - 6 }, LEAF[1]);
  });
  return finish(canvas, INK, { height: 3 });
}

function drawStrawHeap() {
  const canvas = createCanvas(36, 30);
  for (let straw = 0; straw < 150; straw += 1) {
    const share = hash(straw, 1, 2901);
    const x = 17 + (hash(straw, 2, 2901) - 0.5) * (12 + share * 18);
    const y = 5 + share * 19;
    const tilt = (hash(straw, 3, 2901) - 0.5) * 10;
    line(
      canvas,
      { x, y },
      { x: x + tilt, y: y + 3 },
      toneAt(STRAW, 0.95 - share * 0.5 - hash(straw, 4) * 0.25),
    );
  }
  return finish(canvas, INK, { height: 3 });
}

const NEST = { width: 176, height: 144 };

function drawNestBed() {
  const canvas = createCanvas(NEST.width, NEST.height);
  const middle = { x: NEST.width / 2, y: NEST.height / 2 };
  eachPixel(NEST, (x, y) => {
    const dx = (x - middle.x) / (middle.x - 5);
    const dy = (y - middle.y) / (middle.y - 5);
    const reach = Math.hypot(dx, dy);
    if (reach > 0.9) return;
    canvas.set(x, y, toneAt(STRAW, 0.2 + reach * 0.35 + (hash(x >> 2, y, 2902) - 0.5) * 0.3));
  });
  for (let straw = 0; straw < 1500; straw += 1) {
    const angle = hash(straw, 1, 2903) * Math.PI * 2;
    const share = 0.3 + Math.sqrt(hash(straw, 2, 2903)) * 0.66;
    const x = middle.x + Math.cos(angle) * share * (middle.x - 6);
    const y = middle.y + Math.sin(angle) * share * (middle.y - 6);
    const along = angle + Math.PI / 2 + (hash(straw, 3, 2903) - 0.5) * 0.9;
    const length = 5 + hash(straw, 4, 2903) * 6;
    const tone = toneAt(STRAW, share * 0.65 + hash(straw, 5, 2903) * 0.4 - 0.05);
    line(
      canvas,
      { x, y },
      { x: x + Math.cos(along) * length, y: y + Math.sin(along) * length },
      tone,
    );
  }
  return canvas;
}

function drawPuddle(frame) {
  const canvas = createCanvas(48, 32);
  eachPixel({ width: 48, height: 32 }, (x, y) => {
    const dx = (x - 23.5) / 23;
    const dy = (y - 15.5) / 15;
    const angle = Math.atan2(dy, dx);
    const edge = 0.84 + Math.sin(angle * 5 + 1) * 0.08 + Math.sin(angle * 3) * 0.06;
    const reach = Math.hypot(dx, dy) / edge;
    if (reach > 1) return;
    const shine = Math.sin(x * 0.35 + y * 0.8 + (frame * Math.PI) / 2) > 0.86;
    canvas.set(x, y, reach > 0.9 ? JUICE[0] : shine ? JUICE[4] : JUICE[reach > 0.6 ? 1 : 2]);
  });
  return canvas;
}

function drawGlowMoss(frame) {
  const canvas = createCanvas(16, 16);
  for (let tuft = 0; tuft < 26; tuft += 1) {
    const x = 2 + hash(tuft, 1, 2904) * 12;
    const y = 4 + hash(tuft, 2, 2904) * 9;
    canvas.set(x, y, MOSS[tuft % 3]);
    canvas.set(x + 1, y, MOSS[0]);
  }
  paintGlow(canvas, { x: 8, y: 8, radius: 7 }, { color: MOSS[2], frame, alpha: 34 });
  return canvas;
}

function drawSmallShell() {
  const canvas = createCanvas(16, 16);
  fillEllipse(canvas, { x: 8, y: 8, radiusX: 6 }, (x, y, nx, ny) =>
    canvas.set(x, y, toneAt(SHELL, 0.6 - (nx + ny) * 0.3)),
  );
  [
    [5, 6],
    [10, 5],
    [8, 10],
  ].forEach(([x, y]) => {
    fillEllipse(canvas, { x, y, radiusX: 1 }, (px, py) => canvas.set(px, py, CREAM[2]));
    canvas.set(x, y, INK);
  });
  return outline(canvas, INK);
}

export function drawNest() {
  return composeBiome({
    id: 'nest',
    edges: 'organic',
    floor: drawSoil({
      ramp: EARTH,
      seed: 2911,
      details: [
        { count: 6, shapes: PEBBLES, colors: { h: EARTH[4], m: EARTH[3], d: EARTH[0] } },
        { count: 10, shapes: [['ss.'], ['.s', 's.'], ['s.', '.s']], colors: { s: STRAW[2] } },
      ],
    }),
    path: drawSoil({ ramp: STRAW, seed: 2912, contrast: 0.7, speckle: 0.94 }),
    wall: drawWallTile(ROCK),
    passage: [INK, ROCK[0], ROCK[1], EARTH[0]],
    gate: { ramp: ROCK, band: [SHELL[1], SHELL[2], SHELL[3]], ink: INK },
    breakable: drawSmallShell(),
    frame: drawNaturalFrame({
      paintFace: strataFace({ ramp: ROCK, ink: INK, seed: 2913 }),
      paintMass: (canvas, clumps) => paintRock(canvas, clumps, { ramp: ROCK, seed: 2914 }),
      ink: INK,
      post: SHELL,
      seed: 2915,
      rim: { step: 14, size: 13 },
    }),
    hazard: {
      frameMs: 260,
      bank: 7,
      frames: framesOf(LIQUID_FRAMES, (frame) => drawWaves(frame, { ramp: JUICE, seed: 2916 })),
    },
    props: {
      greatShell: tall(3, 3, drawShellRock(3, 1)),
      shell: tall(2, 2, drawShellRock(2, 2)),
      smallShell: tall(1, 1, drawShellRock(1, 3)),
      juiceJar: tall(1, 1, framesOf(4, drawJuiceJar), { frameMs: 300 }),
      berryPile: tall(2, 1, drawBerryPile()),
      strawHeap: tall(2, 1, drawStrawHeap()),
      boulder: tall(1, 1, drawBoulder({ ramp: ROCK, ink: INK, seed: 2917 })),
      toadstool: tall(
        1,
        1,
        framesOf(4, (frame) =>
          drawToadstool(frame, {
            cap: BODY,
            stem: CREAM,
            spots: [SHELL[2], SHELL[3]],
            ink: INK,
            seed: 2918,
            tiles: 1,
          }),
        ),
        { frameMs: 420 },
      ),
      nestBed: flat(11, 9, drawNestBed()),
      juicePuddle: flat(3, 2, framesOf(4, drawPuddle), { frameMs: 300 }),
      glowMoss: flat(1, 1, framesOf(4, drawGlowMoss), { frameMs: 340 }),
      blades: flat(
        1,
        1,
        framesOf(4, (frame) => drawBlades(frame, { colors: STRAW.slice(1, 4), seed: 2919 })),
        { frameMs: 380 },
      ),
    },
  });
}
