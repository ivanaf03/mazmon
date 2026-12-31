import { createCanvas, fillEllipse, fillRect, line } from '../../capsuleArt/pixelCanvas.js';
import { drawRows, eachPixel, hash, softNoise, toneAt } from '../brush.js';
import { paintFoliage } from '../foliage.js';
import { composeBiome, flat, framesOf, tall } from '../kit/biome.js';
import { drawPost, drawWallTile, finish, paintBlock } from '../kit/decor.js';
import { paintGlow } from '../kit/fire.js';
import { drawBlades, drawTree } from '../kit/flora.js';
import { drawNaturalFrame, trunkFace } from '../kit/frames.js';
import { PEBBLES, TUFTS, drawSoil } from '../kit/ground.js';
import { LIQUID_FRAMES, drawWaves } from '../kit/liquid.js';
import { drawPillar, drawUrn, paintColumn } from '../kit/stone.js';

const INK = 0x12142b;
const GRASS = [0x23355c, 0x2a4069, 0x334d77, 0x3f5d86, 0x5779a0];
const DUST = [0x4a4e78, 0x575c88, 0x666b98, 0x787da9, 0x9a9ec4];
const CROWN = [0x2a2a63, 0x3b3c82, 0x5355a3, 0x7577c2, 0xa2a4df, 0xd6d6f8];
const BARK = [0x201d38, 0x322d4f, 0x48416a, 0x635b87, 0x857ea8];
const MARBLE = [0x5a628c, 0x7a83ab, 0x9ca5c6, 0xc3cade, 0xeef1fa];
const PETAL = [0x9c2442, 0xd13a52, 0xf4657a, 0xffb4bd];
const NIGHT = [0x181a35, 0x232649, 0x31355f];
const POND = [0x1f3a76, 0x2b4f94, 0x3d6bb2, 0x74a4dc, 0xe5f3ff];
const LAMP = [0x4d6fd0, 0x86aef8, 0xc7e0ff, 0xffffff];
const GOLD = [0x8a6a2f, 0xc9a04a, 0xf1d684, 0xfff6d2];

const BLOOM = [
  '....rr.rr....',
  '...rppRppr...',
  '..rpppRpppr..',
  '..rppkRkppr..',
  '.rrRRkkkRRrr.',
  'rpppRkkkRpppr',
  'rppppkRkppppr',
  '.rpprRgRrppr.',
  '..rr.rgr.rr..',
  '......g......',
  '..gg..g..gg..',
  '..ggg.g.ggg..',
  '...gg.g.gg...',
  '.....ggg.....',
  '......g......',
];

function drawEternalFlower(frame) {
  const canvas = createCanvas(44, 64);
  paintBlock(canvas, { x: 9, y: 44, width: 25, top: 6, front: 9 }, MARBLE);
  fillRect(canvas, { x: 9, y: 53, width: 25, height: 1 }, GOLD[2]);
  BLOOM.forEach((row, dy) =>
    [...row].forEach((cell, dx) => {
      const color = { r: PETAL[1], p: PETAL[2], R: PETAL[0], k: INK, g: CROWN[2] }[cell];
      if (color !== undefined)
        fillRect(canvas, { x: 9 + dx * 2, y: 15 + dy * 2, width: 2, height: 2 }, color);
    }),
  );
  [17, 24].forEach((x) => fillRect(canvas, { x, y: 18, width: 2, height: 1 }, PETAL[3]));
  finish(canvas, INK, { height: 4 });
  paintGlow(canvas, { x: 21, y: 28, radius: 20 }, { color: PETAL[2], frame, alpha: 32 });
  return canvas;
}

function drawBench() {
  const canvas = createCanvas(38, 32);
  paintBlock(canvas, { x: 3, y: 6, width: 31, top: 2, front: 8 }, MARBLE);
  paintBlock(canvas, { x: 2, y: 15, width: 33, top: 6, front: 3 }, MARBLE);
  [5, 28].forEach((x) => fillRect(canvas, { x, y: 24, width: 4, height: 4 }, MARBLE[1]));
  return finish(canvas, INK, { height: 3 });
}

function drawArchway() {
  const canvas = createCanvas(56, 66);
  [5, 42].forEach((x) => paintColumn(canvas, { x, y: 20, width: 8, height: 38 }, { ramp: MARBLE }));
  eachPixel({ x: 5, y: 3, width: 45, height: 22 }, (x, y, column, row) => {
    const reach = Math.hypot(column - 22, row - 21);
    if (reach > 14 && reach < 22.5) canvas.set(x, y, toneAt(MARBLE, 0.8 - column / 70));
  });
  for (let index = 0; index < 34; index += 1) {
    const angle = Math.PI * (1 + hash(index, 1, 3201));
    const reach = 17 + hash(index, 2, 3201) * 7;
    const spot = {
      x: Math.round(27 + Math.cos(angle) * reach),
      y: Math.round(24 + Math.sin(angle) * reach),
    };
    const isRose = index % 3 === 0;
    fillEllipse(canvas, { ...spot, radiusX: isRose ? 2 : 1 }, (x, y, nx, ny) =>
      canvas.set(x, y, isRose ? PETAL[nx + ny < 0 ? 2 : 1] : CROWN[(index % 3) + 1]),
    );
  }
  return finish(canvas, INK, { height: 3 });
}

const MOON = { width: 144, height: 112 };

function drawMoonField(frame) {
  const canvas = createCanvas(MOON.width, MOON.height);
  eachPixel(MOON, (x, y) => {
    const dx = (x - 71.5) / 71;
    const dy = (y - 55.5) / 55;
    const reach = Math.hypot(dx, dy);
    if (reach > 1) return;
    const veil = softNoise(x, y, { cell: 16, period: 144, seed: 3202 });
    canvas.set(
      x,
      y,
      reach > 0.96 ? DUST[4] : DUST[3],
      Math.round((90 - reach * 50) * (0.6 + veil * 0.6)),
    );
  });
  for (let index = 0; index < 90; index += 1) {
    const angle = hash(index, 1, 3203) * Math.PI * 2;
    const reach = 0.62 + hash(index, 2, 3203) * 0.36;
    const x = Math.round(71 + Math.cos(angle) * reach * 68);
    const y = Math.round(55 + Math.sin(angle) * reach * 52);
    const isRed = hash(index, 3, 3203) > 0.45;
    const lit = (index + frame) % 4 === 0;
    const colors = { p: isRed ? PETAL[lit ? 3 : 2] : CROWN[lit ? 5 : 4], c: GOLD[2], g: CROWN[1] };
    drawRows(canvas, { x: x - 1, y: y - 1 }, ['.p.', 'pcp', '.p.', '.g.'], colors);
  }
  return canvas;
}

function drawRedLilies(frame) {
  const canvas = createCanvas(16, 22);
  [
    [3, 8],
    [8, 4],
    [12, 9],
  ].forEach(([x, y], index) => {
    const lean = (frame + index) % 4 === 1 ? 1 : 0;
    line(canvas, { x, y: 19 }, { x: x + lean, y: y + 3 }, CROWN[2]);
    drawRows(canvas, { x: x + lean - 2, y }, ['r.p.r', '.rkr.', 'prkrp', '.r.r.'], {
      r: PETAL[1],
      p: PETAL[2],
      k: INK,
    });
  });
  return canvas;
}

function drawFirefly(frame) {
  const canvas = createCanvas(16, 16);
  const x = [5, 7, 10, 8][frame];
  const y = [9, 6, 7, 10][frame];
  fillRect(canvas, { x, y, width: 2, height: 2 }, GOLD[3]);
  paintGlow(canvas, { x, y, radius: 5 }, { color: GOLD[2], frame, alpha: 50 });
  return canvas;
}

export function drawVigil() {
  return composeBiome({
    id: 'vigil',
    edges: 'organic',
    floor: drawSoil({
      ramp: GRASS,
      seed: 3211,
      contrast: 0.5,
      details: [{ count: 10, shapes: TUFTS, colors: { h: GRASS[4], m: GRASS[3], d: GRASS[0] } }],
    }),
    path: drawSoil({
      ramp: DUST,
      seed: 3212,
      contrast: 0.5,
      details: [{ count: 6, shapes: PEBBLES, colors: { h: DUST[4], m: DUST[3], d: DUST[0] } }],
    }),
    wall: drawWallTile(CROWN),
    passage: [INK, NIGHT[1], NIGHT[2], DUST[0]],
    gate: { ramp: MARBLE, band: [PETAL[0], PETAL[1], PETAL[2]], ink: INK },
    breakable: drawUrn({ ramp: MARBLE, ink: INK, band: PETAL[1] }),
    frame: drawNaturalFrame({
      paintFace: trunkFace({ ramp: BARK, ink: NIGHT[0], seed: 3213 }),
      paintMass: (canvas, clumps) => paintFoliage(canvas, clumps, { ramp: CROWN, seed: 3214 }),
      ink: INK,
      post: MARBLE,
      seed: 3215,
    }),
    hazard: {
      frameMs: 240,
      bank: 6,
      frames: framesOf(LIQUID_FRAMES, (frame) => drawWaves(frame, { ramp: POND, seed: 3216 })),
    },
    props: {
      eternalFlower: tall(2, 1, framesOf(4, drawEternalFlower), { frameMs: 420 }),
      bench: tall(2, 1, drawBench()),
      archway: tall(3, 1, drawArchway()),
      pillar: tall(1, 1, drawPillar({ ramp: MARBLE, ink: INK, seed: 2, moss: CROWN })),
      brokenPillar: tall(
        1,
        1,
        drawPillar({ ramp: MARBLE, ink: INK, broken: true, seed: 3, moss: CROWN }),
      ),
      moonTree: tall(
        1,
        1,
        framesOf(4, (frame) => drawTree(frame, { crown: CROWN, bark: BARK, ink: INK, seed: 3221 })),
        { frameMs: 480 },
      ),
      lamp: tall(
        1,
        1,
        framesOf(4, (frame) => drawPost({ ramp: MARBLE, ink: INK, light: LAMP, frame })),
        { frameMs: 280 },
      ),
      moonField: flat(9, 7, framesOf(4, drawMoonField), { frameMs: 460 }),
      lilies: flat(1, 1, framesOf(4, drawRedLilies), { frameMs: 460 }),
      firefly: flat(1, 1, framesOf(4, drawFirefly), { frameMs: 380 }),
      blades: flat(
        1,
        1,
        framesOf(4, (frame) => drawBlades(frame, { colors: CROWN.slice(1, 4), seed: 3222 })),
        { frameMs: 380 },
      ),
    },
  });
}
