import { createCanvas, fillEllipse, fillRect, line } from '../../capsuleArt/pixelCanvas.js';
import { eachPixel, hash, softNoise, toneAt } from '../brush.js';
import { composeBiome, flat, framesOf, tall } from '../kit/biome.js';
import { drawWallTile, finish, paintBlock } from '../kit/decor.js';
import { paintGlow } from '../kit/fire.js';
import { drawNaturalFrame, strataFace } from '../kit/frames.js';
import { CRACKS, PEBBLES, drawFlagstones, drawSoil, scatter } from '../kit/ground.js';
import { LIQUID_FRAMES, drawChasm } from '../kit/liquid.js';
import { castShadow, drawBoulder, drawSpikes, paintRock } from '../kit/rock.js';
import { drawPillar } from '../kit/stone.js';

const INK = 0x0f0a1e;
const FLOOR = [0x272042, 0x30284f, 0x3a315e, 0x473c70, 0x5f5390];
const LANE = [0x3b2d5f, 0x483873, 0x574488, 0x6b559f, 0x8d76c2];
const ROCK = [0x1b1530, 0x2a2147, 0x3c3063, 0x54447f, 0x7b69a8];
const SHADE = [0x35106b, 0x5b22a8, 0x8a43dc, 0xbd83fb, 0xf3e2ff];
const EMBER = [0x8d2b6a, 0xe0559a, 0xff9fc4];
const STONE = [0x3f3a5c, 0x57517a, 0x746d99, 0x9a93ba, 0xcbc6e0];
const PIT = [0x06030f, 0x0c061c, 0x150b2e, 0x211245];
const TITAN = [
  { x: 14, base: 82, height: 40, width: 15, lean: -11 },
  { x: 62, base: 82, height: 44, width: 15, lean: 11 },
  { x: 26, base: 83, height: 60, width: 19, lean: -5 },
  { x: 50, base: 83, height: 64, width: 19, lean: 6 },
  { x: 38, base: 85, height: 82, width: 24, lean: 0 },
  { x: 25, base: 88, height: 24, width: 13, lean: -5 },
  { x: 52, base: 88, height: 26, width: 13, lean: 5 },
];
const CLUSTER = [
  { x: 9, base: 38, height: 20, width: 9, lean: -5 },
  { x: 30, base: 38, height: 22, width: 9, lean: 6 },
  { x: 20, base: 40, height: 34, width: 13, lean: 1 },
  { x: 14, base: 41, height: 12, width: 8, lean: -3 },
];

function drawCrystal(spikes, size, tallest) {
  return (frame) => {
    const canvas = drawSpikes(spikes, {
      size,
      ramp: SHADE,
      ink: INK,
      shadow: { lift: 5, reach: 0.46, height: 5 },
    });
    const spike = spikes[tallest];
    const y = Math.round(spike.base - spike.height * [0.2, 0.45, 0.7, 0.9][frame]);
    [-2, -1, 0, 1, 2].forEach((step) =>
      canvas.set(spike.x + step, y + Math.abs(step), 0xffffff, 220),
    );
    const glow = { x: size.width >> 1, y: (size.height * 0.6) | 0, radius: (size.width >> 1) - 1 };
    paintGlow(canvas, glow, { color: SHADE[2], frame, alpha: 22 });
    return canvas;
  };
}

function drawFloating(frame) {
  const bob = [0, -1, -2, -1][frame];
  const canvas = createCanvas(20, 44);
  for (let row = 0; row < 24; row += 1) {
    const half = row < 9 ? 1 + row * 0.62 : 6.6 - (row - 9) * 0.44;
    for (let dx = -half; dx <= half; dx += 1)
      canvas.set(
        9 + dx,
        8 + row + bob,
        toneAt(SHADE, (dx < 0 ? 0.75 : 0.35) + (row === 9 ? 0.2 : 0)),
      );
  }
  finish(canvas, INK, { reach: 0.3, height: 2, lift: 3 });
  paintGlow(canvas, { x: 9, y: 19 + bob, radius: 9 }, { color: EMBER[1], frame, alpha: 30 });
  return canvas;
}

const RIFT = { width: 144, height: 112 };

function drawRift(frame) {
  const canvas = createCanvas(RIFT.width, RIFT.height);
  eachPixel(RIFT, (x, y) => {
    const dx = (x - 71.5) / 71;
    const dy = (y - 55.5) / 55;
    const reach = Math.hypot(dx, dy);
    if (reach > 1) return;
    const angle = Math.atan2(dy, dx);
    const swirl = Math.sin(angle * 4 + reach * 11 - (frame * Math.PI) / 2);
    const veil = softNoise(x, y, { cell: 16, period: 144, seed: 3401 });
    const isRim = Math.abs(reach - 0.96) < 0.025;
    const isArm = swirl > 0.82 && reach > 0.2;
    canvas.set(
      x,
      y,
      isRim
        ? SHADE[3]
        : isArm
          ? SHADE[2]
          : toneAt([PIT[2], PIT[3], SHADE[0]], veil * 0.8 + reach * 0.2),
    );
  });
  return canvas;
}

function drawShards() {
  return drawSpikes(
    [
      { x: 4, base: 14, height: 9, width: 5, lean: -2 },
      { x: 12, base: 15, height: 11, width: 5, lean: 2 },
      { x: 8, base: 15, height: 6, width: 4, lean: 0 },
    ],
    { size: { width: 16, height: 17 }, ramp: SHADE, ink: INK },
  );
}

function drawThrone() {
  const canvas = createCanvas(40, 58);
  paintBlock(canvas, { x: 5, y: 40, width: 29, top: 5, front: 8 }, STONE);
  eachPixel({ x: 9, y: 8, width: 21, height: 28 }, (x, y, column, row) => {
    const peak = Math.abs(column - 10) * 0.7;
    if (row > peak - 2)
      canvas.set(x, y, toneAt(SHADE, 0.62 - column / 40 + ((column + row) % 6 === 0 ? 0.2 : 0)));
  });
  paintBlock(canvas, { x: 9, y: 32, width: 21, top: 6, front: 5 }, STONE);
  [5, 29].forEach((x) => paintBlock(canvas, { x, y: 27, width: 5, top: 4, front: 12 }, STONE));
  return finish(canvas, INK, { height: 4 });
}

function drawBreakable() {
  const canvas = createCanvas(16, 16);
  fillEllipse(canvas, { x: 8, y: 11, radiusX: 6, radiusY: 3 }, (x, y) => canvas.set(x, y, ROCK[3]));
  [
    [5, 3, 5],
    [8, 1, 6],
    [11, 4, 5],
  ].forEach(([x, y, height]) => {
    fillRect(canvas, { x, y, width: 2, height: height + 4 }, SHADE[3]);
    line(canvas, { x: x + 1, y }, { x: x + 1, y: y + height + 3 }, SHADE[1]);
  });
  return finish(canvas, INK, { lift: 1, height: 1 });
}

export function drawCrystalBiome() {
  const floor = drawFlagstones({ ramp: FLOOR, joint: ROCK[0], seed: 3411, wear: 0.26 });
  scatter(floor, { count: 7, shapes: CRACKS, colors: { d: SHADE[1] }, seed: 3412 });
  return composeBiome({
    id: 'crystal',
    edges: 'organic',
    floor,
    path: drawSoil({
      ramp: LANE,
      seed: 3413,
      contrast: 0.5,
      details: [{ count: 7, shapes: PEBBLES, colors: { h: SHADE[3], m: SHADE[2], d: LANE[0] } }],
    }),
    wall: drawWallTile(ROCK),
    passage: [INK, ROCK[0], ROCK[1], LANE[0]],
    gate: { ramp: STONE, band: [SHADE[1], SHADE[2], SHADE[3]], ink: INK },
    breakable: drawBreakable(),
    frame: drawNaturalFrame({
      paintFace: strataFace({ ramp: ROCK, ink: INK, seed: 3414, layer: 7 }),
      paintMass: (canvas, clumps) => {
        paintRock(canvas, clumps, { ramp: ROCK, seed: 3415 });
        eachPixel({ width: canvas.width, height: canvas.height }, (x, y) => {
          if (canvas.alphaAt(x, y) && hash(x >> 1, y >> 1, 3416) > 0.985)
            canvas.set(x, y, SHADE[3]);
        });
      },
      ink: INK,
      post: STONE,
      seed: 3417,
      rim: { step: 13, size: 12 },
    }),
    hazard: {
      frameMs: 240,
      bank: 8,
      frames: framesOf(LIQUID_FRAMES, (frame) =>
        drawChasm(frame, { ramp: PIT, mist: 0x3f1c7a, glow: [SHADE[2], SHADE[4]], seed: 3418 }),
      ),
    },
    props: {
      titan: tall(4, 3, framesOf(4, drawCrystal(TITAN, { width: 78, height: 94 }, 4)), {
        frameMs: 300,
      }),
      cluster: tall(2, 1, framesOf(4, drawCrystal(CLUSTER, { width: 40, height: 46 }, 2)), {
        frameMs: 300,
      }),
      floating: tall(1, 1, framesOf(4, drawFloating), { frameMs: 260 }),
      throne: tall(2, 1, drawThrone()),
      pillar: tall(1, 1, drawPillar({ ramp: STONE, ink: INK, seed: 4 })),
      brokenPillar: tall(1, 1, drawPillar({ ramp: STONE, ink: INK, broken: true, seed: 5 })),
      boulder: tall(1, 1, drawBoulder({ ramp: ROCK, ink: INK, seed: 3419 })),
      rift: flat(9, 7, framesOf(4, drawRift), { frameMs: 280 }),
      shards: flat(1, 1, castShadow(drawShards(), INK, { lift: 1, height: 1 })),
    },
  });
}
