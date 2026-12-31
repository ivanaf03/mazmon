import { createCanvas, fillEllipse, fillRect, line } from '../../capsuleArt/pixelCanvas.js';
import { eachPixel, hash, softNoise, toneAt } from '../brush.js';
import { paintFoliage } from '../foliage.js';
import { composeBiome, flat, framesOf, tall } from '../kit/biome.js';
import { drawWallTile, finish, paintBlock } from '../kit/decor.js';
import { paintGlow } from '../kit/fire.js';
import { SWAY, drawBlades, drawDeadTree, drawToadstool, drawTree } from '../kit/flora.js';
import { drawNaturalFrame, trunkFace } from '../kit/frames.js';
import { PEBBLES, TUFTS, drawSoil } from '../kit/ground.js';
import { LIQUID_FRAMES, drawWaves } from '../kit/liquid.js';
import { drawBoulder } from '../kit/rock.js';
import { drawUrn } from '../kit/stone.js';

const INK = 0x0b0716;
const MOSS = [0x1e1834, 0x261f3f, 0x2f274c, 0x3b325d, 0x544a7a];
const ASH = [0x352a4a, 0x41345a, 0x4e406b, 0x5e4f7d, 0x7d6ca0];
const LEAF = [0x160e2b, 0x231641, 0x34215c, 0x4a307c, 0x67469f, 0x8d69c4];
const BARK = [0x120d1f, 0x211831, 0x342747, 0x4c3b62, 0x6d5886];
const ROCK = [0x241d38, 0x362d4e, 0x4c4168, 0x675a86, 0x8f81ae];
const EYE = [0x8c1f3f, 0xe23f55, 0xff9a7c];
const GLOW = [0x3a2a8a, 0x6f55e0, 0xb29cff, 0xefe8ff];
const BLIGHT = [0x231048, 0x35186b, 0x4c2590, 0x7a49c4, 0xc6a3f5];
const CAPS = [0x2c2270, 0x4636a0, 0x6a57d3, 0x9d8cf5];

function drawShrine(frame) {
  const canvas = createCanvas(46, 60);
  paintBlock(canvas, { x: 5, y: 42, width: 35, top: 5, front: 8 }, ROCK);
  fillRect(canvas, { x: 10, y: 22, width: 25, height: 21 }, BARK[2]);
  fillRect(canvas, { x: 14, y: 26, width: 17, height: 17 }, INK);
  for (let row = 0; row < 12; row += 1)
    fillRect(
      canvas,
      { x: 22 - row * 1.6 - 2, y: 11 + row, width: 5 + Math.round(row * 3.2), height: 1 },
      toneAt(LEAF, 0.85 - row * 0.05),
    );
  [16, 28].forEach((x) => fillRect(canvas, { x, y: 26, width: 1, height: 17 }, BARK[4]));
  line(canvas, { x: 13, y: 24 }, { x: 20, y: 32 }, BARK[0]);
  fillRect(canvas, { x: 20, y: 6, width: 5, height: 6 }, BARK[3]);
  finish(canvas, INK, { height: 4 });
  [19, 25].forEach((x) =>
    fillRect(canvas, { x, y: 33, width: 2, height: 2 }, EYE[frame % 2 ? 2 : 1]),
  );
  paintGlow(canvas, { x: 22, y: 34, radius: 12 }, { color: GLOW[1], frame, alpha: 40 });
  return canvas;
}

function drawThorns(seed) {
  return () => {
    const canvas = createCanvas(40, 40);
    for (let vine = 0; vine < 6; vine += 1) {
      const from = { x: 6 + vine * 5, y: 34 };
      const bend = (hash(vine, 1, seed) - 0.5) * 26;
      for (let step = 0; step < 28; step += 1) {
        const share = step / 28;
        const x = from.x + Math.sin(share * Math.PI) * bend;
        const y = from.y - Math.sin(share * Math.PI * 0.7) * (18 + hash(vine, 2, seed) * 10);
        [0, 1, 2].forEach((thick) => canvas.set(x + thick, y, LEAF[4 - thick]));
        if (step % 6 === 3) [-1, -2].forEach((reach) => canvas.set(x + reach, y - 1, LEAF[5]));
      }
    }
    return finish(canvas, INK, { height: 4 });
  };
}

function drawEyes(frame) {
  const canvas = createCanvas(16, 16);
  if (frame === 3) return canvas;
  const open = [2, 2, 1][frame];
  [4, 10].forEach((x) => fillRect(canvas, { x, y: 8 - open, width: 2, height: open }, EYE[1]));
  [4, 10].forEach((x) => canvas.set(x, 8 - open, EYE[2]));
  paintGlow(canvas, { x: 8, y: 7, radius: 7 }, { color: EYE[1], frame, alpha: 20 });
  return canvas;
}

const HOLLOW = { width: 144, height: 112 };

function drawHollow(frame) {
  const canvas = createCanvas(HOLLOW.width, HOLLOW.height);
  eachPixel(HOLLOW, (x, y) => {
    const dx = (x - 71.5) / 71;
    const dy = (y - 55.5) / 55;
    const angle = Math.atan2(dy, dx);
    const ragged = 0.9 + Math.sin(angle * 9 + 1) * 0.04 + Math.sin(angle * 5) * 0.05;
    const reach = Math.hypot(dx, dy) / ragged;
    if (reach > 1) return;
    const veil = softNoise(x, y, { cell: 8, period: 144, seed: 3601 });
    const root = Math.abs(Math.sin(angle * 6 + veil * 3)) < 0.1 && reach > 0.45;
    const rune = Math.abs(reach - 0.42) < 0.02 || Math.abs(reach - 0.36) < 0.012;
    if (rune) return canvas.set(x, y, GLOW[[0, 1, 2, 1][frame]]);
    canvas.set(
      x,
      y,
      root ? BARK[3] : toneAt([INK, ...MOSS.slice(0, 3)], 0.15 + reach * 0.55 + (veil - 0.5) * 0.4),
    );
  });
  return canvas;
}

function drawSpore(frame) {
  const canvas = createCanvas(16, 22);
  [0, 1, 2].forEach((spore) => {
    const rise = (frame * 4 + spore * 6) % 18;
    canvas.set(4 + spore * 4 + SWAY[(frame + spore) % 4], 19 - rise, GLOW[2], 220 - rise * 8);
  });
  paintGlow(canvas, { x: 8, y: 15, radius: 5 }, { color: GLOW[1], frame, alpha: 30 });
  return canvas;
}

function drawStump() {
  const canvas = createCanvas(38, 32);
  eachPixel({ x: 5, y: 10, width: 27, height: 17 }, (x, y, column, row) => {
    const flare = row > 11 ? row - 11 : 0;
    canvas.set(
      x + (column < 13 ? -flare : flare) * 0.4,
      y,
      toneAt(BARK, 0.75 - (column / 27) * 0.5),
    );
  });
  fillEllipse(canvas, { x: 18, y: 10, radiusX: 13, radiusY: 5 }, (x, y, nx, ny) =>
    canvas.set(x, y, Math.floor(Math.hypot(nx, ny) * 5) % 2 ? BARK[4] : BARK[3]),
  );
  return finish(canvas, INK, { height: 3 });
}

export function drawSunless() {
  const tree = { crown: LEAF, bark: BARK, ink: INK };
  const toadstool = {
    cap: CAPS,
    stem: [ASH[2], ASH[3], ASH[4]],
    spots: [GLOW[2], GLOW[3]],
    ink: INK,
  };
  return composeBiome({
    id: 'sunless',
    edges: 'organic',
    floor: drawSoil({
      ramp: MOSS,
      seed: 3611,
      details: [{ count: 9, shapes: TUFTS, colors: { h: MOSS[4], m: MOSS[3], d: MOSS[0] } }],
    }),
    path: drawSoil({
      ramp: ASH,
      seed: 3612,
      contrast: 0.5,
      details: [{ count: 6, shapes: PEBBLES, colors: { h: ASH[4], m: ASH[3], d: ASH[0] } }],
    }),
    wall: drawWallTile(LEAF),
    passage: [INK, LEAF[0], LEAF[1], ASH[0]],
    gate: { ramp: BARK, band: [EYE[0], EYE[1], EYE[2]], ink: INK },
    breakable: drawUrn({ ramp: ROCK, ink: INK, band: GLOW[1] }),
    frame: drawNaturalFrame({
      paintFace: trunkFace({ ramp: BARK, ink: INK, seed: 3613, spacing: 16 }),
      paintMass: (canvas, clumps) => paintFoliage(canvas, clumps, { ramp: LEAF, seed: 3614 }),
      ink: INK,
      post: BARK,
      seed: 3615,
      rim: { step: 12, size: 12 },
    }),
    hazard: {
      frameMs: 260,
      bank: 7,
      frames: framesOf(LIQUID_FRAMES, (frame) => drawWaves(frame, { ramp: BLIGHT, seed: 3616 })),
    },
    props: {
      shrine: tall(2, 2, framesOf(4, drawShrine), { frameMs: 420 }),
      darkTree: tall(
        1,
        1,
        framesOf(4, (frame) => drawTree(frame, { ...tree, seed: 3617 })),
        {
          frameMs: 520,
        },
      ),
      deadTree: tall(1, 1, drawDeadTree({ bark: BARK, ink: INK, seed: 3618 })),
      thorns: tall(2, 1, drawThorns(3619)()),
      stump: tall(2, 1, drawStump()),
      toadstool: tall(
        2,
        1,
        framesOf(4, (frame) => drawToadstool(frame, { ...toadstool, seed: 3620, tiles: 2 })),
        { frameMs: 440 },
      ),
      boulder: tall(1, 1, drawBoulder({ ramp: ROCK, ink: INK, seed: 3621 })),
      hollow: flat(9, 7, framesOf(4, drawHollow), { frameMs: 380 }),
      eyes: flat(1, 1, framesOf(4, drawEyes), { frameMs: 620 }),
      spores: flat(1, 1, framesOf(4, drawSpore), { frameMs: 320 }),
      blades: flat(
        1,
        1,
        framesOf(4, (frame) => drawBlades(frame, { colors: LEAF.slice(2, 5), seed: 3622 })),
        { frameMs: 400 },
      ),
    },
  });
}
