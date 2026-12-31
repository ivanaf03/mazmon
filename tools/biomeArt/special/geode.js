import { createCanvas, outline, paste } from '../../capsuleArt/pixelCanvas.js';
import { eachPixel, hash, softNoise, toneAt } from '../brush.js';
import { composeBiome, flat, framesOf, tall } from '../kit/biome.js';
import { drawWallTile } from '../kit/decor.js';
import { paintGlow } from '../kit/fire.js';
import { drawNaturalFrame, strataFace } from '../kit/frames.js';
import { CRACKS, PEBBLES, drawSoil, scatter } from '../kit/ground.js';
import { LIQUID_FRAMES, drawWaves } from '../kit/liquid.js';
import { drawBoulder, drawSpikes, paintRock } from '../kit/rock.js';

const INK = 0x171427;
const FLOOR = [0x3b3553, 0x463f62, 0x524b71, 0x615983, 0x7b739e];
const LANE = [0x565078, 0x645e88, 0x736d99, 0x857fab, 0xa39dc4];
const ROCK = [0x25203a, 0x352e50, 0x4a4169, 0x635887, 0x8a7eae];
const GEMS = {
  fire: [0x7d1f1c, 0xc03a26, 0xf26d3a, 0xffb36b, 0xfff0c9],
  water: [0x16408f, 0x2566cc, 0x4a9df2, 0x94d6ff, 0xf0fbff],
  leaf: [0x125b3a, 0x1f8a4e, 0x47c26a, 0x9deb94, 0xf0ffdf],
  moon: [0x4b2f86, 0x7349bd, 0xa57be8, 0xd5bcff, 0xfaf3ff],
};
const LAKE = [0x2b3d8c, 0x3a58b0, 0x5380d2, 0x86b6f0, 0xe6f6ff];
const SPIRES = [
  { x: 10, base: 38, height: 22, width: 9, lean: -5 },
  { x: 30, base: 38, height: 24, width: 9, lean: 6 },
  { x: 20, base: 39, height: 34, width: 12, lean: 0 },
  { x: 14, base: 41, height: 14, width: 8, lean: -3 },
  { x: 27, base: 41, height: 15, width: 8, lean: 3 },
];
const GREAT = [
  { x: 14, base: 66, height: 38, width: 15, lean: -9 },
  { x: 48, base: 66, height: 42, width: 15, lean: 9 },
  { x: 31, base: 67, height: 62, width: 21, lean: 1 },
  { x: 20, base: 70, height: 26, width: 13, lean: -5 },
  { x: 43, base: 70, height: 28, width: 13, lean: 5 },
  { x: 31, base: 72, height: 18, width: 12, lean: 0 },
];

function drawCluster(spikes, size, ramp) {
  return (frame) => {
    const canvas = drawSpikes(spikes, {
      size,
      ramp,
      ink: INK,
      shadow: { lift: 4, reach: 0.46, height: 4 },
    });
    const { x, base, height } = spikes[2];
    const spark = { x: x - 1, y: Math.round(base - height * [0.75, 0.5, 0.25, 0.6][frame]) };
    [-1, 0, 1].forEach((step) => {
      canvas.set(spark.x + step, spark.y, 0xffffff);
      canvas.set(spark.x, spark.y + step, 0xffffff);
    });
    const glow = { x: size.width >> 1, y: size.height >> 1, radius: (size.width >> 1) - 1 };
    paintGlow(canvas, glow, { color: ramp[2], frame, alpha: 26 });
    return canvas;
  };
}

function drawShards(ramp) {
  const shards = [
    { x: 4, base: 14, height: 9, width: 5, lean: -2 },
    { x: 11, base: 15, height: 11, width: 5, lean: 2 },
    { x: 8, base: 15, height: 6, width: 4, lean: 0 },
  ];
  return drawSpikes(shards, { size: { width: 16, height: 17 }, ramp, ink: INK });
}

function drawGeodeRock() {
  const canvas = createCanvas(40, 40);
  paste(canvas, drawBoulder({ ramp: ROCK, ink: INK, seed: 2601 }, 2), { x: 1 });
  eachPixel({ x: 10, y: 12, width: 19, height: 16 }, (x, y, column, row) => {
    const reach = Math.hypot((column - 9) / 9, (row - 8) / 8);
    if (reach > 1) return;
    const facet = hash(x >> 1, y >> 1, 2602);
    canvas.set(
      x,
      y,
      reach > 0.86 ? 0xf3e9ff : toneAt(GEMS.moon, 0.15 + (1 - reach) * 0.5 + facet * 0.35),
    );
  });
  return canvas;
}

const MANDALA = 112;

function drawMandala(frame) {
  const canvas = createCanvas(MANDALA, MANDALA);
  const middle = (MANDALA - 1) / 2;
  const ramps = Object.values(GEMS);
  eachPixel({ width: MANDALA, height: MANDALA }, (x, y) => {
    const dx = (x - middle) / middle;
    const dy = (y - middle) / middle;
    const reach = Math.hypot(dx, dy);
    if (reach > 1) return;
    const angle = (Math.atan2(dy, dx) / (Math.PI * 2) + 1) % 1;
    const petal = (angle * 8) % 1;
    const half = Math.sin(Math.min(1, Math.max(0, (reach - 0.3) / 0.55)) * Math.PI) * 0.42;
    const across = Math.abs(petal - 0.5);
    const isRing = Math.abs(reach - 0.97) < 0.02 || Math.abs(reach - 0.26) < 0.02;
    if (isRing) return canvas.set(x, y, LANE[4]);
    if (across < half) {
      const ramp = ramps[Math.floor(angle * 8) % ramps.length];
      const lit = [0, 0.06, 0.12, 0.06][frame];
      const edge = half - across < 0.05 ? 0.3 : 0;
      return canvas.set(x, y, toneAt(ramp, (petal < 0.5 ? 0.5 : 0.28) + edge + lit));
    }
    const veil = softNoise(x, y, { cell: 8, period: MANDALA, seed: 2603 });
    canvas.set(x, y, toneAt(LANE, 0.15 + veil * 0.4));
  });
  return canvas;
}

export function drawGeode() {
  const floor = drawSoil({ ramp: FLOOR, seed: 2611, contrast: 0.5 });
  scatter(floor, { count: 6, shapes: CRACKS, colors: { d: ROCK[1] }, seed: 2612 });
  Object.values(GEMS).forEach((ramp, index) =>
    scatter(floor, {
      count: 2,
      shapes: [['m'], ['mh']],
      colors: { h: ramp[3], m: ramp[2] },
      seed: 2613 + index,
    }),
  );
  const bigSize = { width: 64, height: 78 };
  const size = { width: 40, height: 46 };
  const clusters = Object.entries(GEMS).flatMap(([name, ramp]) => [
    [`${name}Cluster`, tall(2, 1, framesOf(4, drawCluster(SPIRES, size, ramp)), { frameMs: 340 })],
    [`${name}Shards`, flat(1, 1, drawShards(ramp))],
  ]);
  return composeBiome({
    id: 'geode',
    edges: 'organic',
    floor,
    path: drawSoil({
      ramp: LANE,
      seed: 2621,
      contrast: 0.5,
      details: [{ count: 6, shapes: PEBBLES, colors: { h: LANE[4], m: LANE[2], d: LANE[0] } }],
    }),
    wall: drawWallTile(ROCK),
    passage: [INK, ROCK[0], ROCK[1], LANE[0]],
    gate: { ramp: ROCK, band: [GEMS.moon[1], GEMS.moon[2], GEMS.moon[3]], ink: INK },
    breakable: outline(paintSmallGeode(), INK),
    frame: drawNaturalFrame({
      paintFace: strataFace({ ramp: ROCK, ink: INK, seed: 2622, layer: 6 }),
      paintMass: (canvas, clumps) => paintRock(canvas, clumps, { ramp: ROCK, seed: 2623 }),
      ink: INK,
      post: LANE,
      seed: 2624,
      rim: { step: 13, size: 12 },
    }),
    hazard: {
      frameMs: 240,
      bank: 7,
      frames: framesOf(LIQUID_FRAMES, (frame) => drawWaves(frame, { ramp: LAKE, seed: 2625 })),
    },
    props: {
      great: tall(4, 2, framesOf(4, drawCluster(GREAT, bigSize, GEMS.moon)), { frameMs: 340 }),
      ...Object.fromEntries(clusters),
      geodeRock: tall(2, 2, drawGeodeRock()),
      boulder: tall(1, 1, drawBoulder({ ramp: ROCK, ink: INK, seed: 2626 })),
      mandala: flat(7, 7, framesOf(4, drawMandala), { frameMs: 360 }),
    },
  });
}

function paintSmallGeode() {
  const canvas = createCanvas(16, 16);
  paintRock(canvas, [{ x: 8, y: 8, radius: 6.5 }], { ramp: ROCK, seed: 2631 });
  eachPixel({ x: 5, y: 5, width: 6, height: 6 }, (x, y, column, row) => {
    if (Math.hypot(column - 2.5, row - 2.5) < 3)
      canvas.set(x, y, toneAt(GEMS.moon, 0.3 + hash(x, y, 2632) * 0.7));
  });
  return canvas;
}
