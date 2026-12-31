import { createCanvas, fillRect, line, outline } from '../../capsuleArt/pixelCanvas.js';
import { drawRows, eachPixel, toneAt } from '../brush.js';
import { composeBiome, flat, framesOf, onWall, tall } from '../kit/biome.js';
import { drawBanner, drawPost, drawRug, drawWallTile, finish, paintBlock } from '../kit/decor.js';
import { drawBlossoms } from '../kit/flora.js';
import { drawMasonryFrame } from '../kit/frames.js';
import { drawSlabs } from '../kit/ground.js';
import { LIQUID_FRAMES, drawChasm } from '../kit/liquid.js';
import { drawPillar, drawUrn, paintColumn } from '../kit/stone.js';

const INK = 0x0d0c16;
const MARBLE = [0x23222f, 0x2c2b3b, 0x363548, 0x434257, 0x5d5c75];
const VEIN = 0x17161f;
const BLUE = [0x18265c, 0x203378, 0x2b4496, 0x3c5ab2, 0x6884d2];
const GOLD = [0x7a5320, 0xb07f30, 0xddb04a, 0xf6da84, 0xfff6cf];
const BRICK = [0x1f1d2c, 0x2b293b, 0x39374c, 0x4b4962, 0x6b6985];
const CAP = [0x15141f, 0x1e1d2b, 0x292839, 0x37364b, 0x524f6c];
const IVORY = [0x8a8798, 0xb3b0bf, 0xd5d3dc, 0xf0eff3, 0xffffff];
const LACQUER = [0x0c0b12, 0x16151f, 0x242331, 0x3d3b50, 0x7a7896];
const GRACIDEA = [0xc6397f, 0xee6fa8, 0xffb3d1];
const LEAF = [0x23513c, 0x37784f, 0x5ba869];
const PIT = [0x07060e, 0x0c0b18, 0x141226, 0x1c1a34];
const GLASS = [0x3553c9, 0x5fa1f2, 0xf6d86a, 0xe85d93, 0x7a4fc4, 0x4cc79a];
const LAMP = [0x8f6b2a, 0xe0b355, 0xffe39a, 0xfffbe6];

function drawPiano() {
  const canvas = createCanvas(74, 70);
  for (let row = 0; row < 34; row += 1) {
    const right = row < 14 ? 40 + Math.sin((row / 14) * Math.PI * 0.5) * 24 : 64 - (row - 14) * 0.1;
    fillRect(
      canvas,
      { x: 6, y: 16 + row, width: Math.round(right), height: 1 },
      LACQUER[row < 2 ? 4 : 2],
    );
  }
  eachPixel({ x: 10, y: 4, width: 50, height: 26 }, (x, y, column, row) => {
    const isLid = column > 26 - row * 1.6 && column < 48 - (26 - row) * 0.35;
    if (isLid) canvas.set(x, y, column + row < 34 ? LACQUER[3] : LACQUER[1]);
  });
  line(canvas, { x: 26, y: 32 }, { x: 32, y: 14 }, GOLD[2]);
  for (let x = 14; x < 58; x += 3) line(canvas, { x, y: 31 }, { x: x + 3, y: 38 }, GOLD[1]);
  fillRect(canvas, { x: 6, y: 42, width: 62, height: 5 }, IVORY[3]);
  for (let x = 8; x < 66; x += 2)
    fillRect(canvas, { x, y: 42, width: 1, height: x % 7 < 3 ? 3 : 5 }, x % 7 < 3 ? INK : IVORY[1]);
  fillRect(canvas, { x: 5, y: 47, width: 64, height: 7 }, LACQUER[1]);
  fillRect(canvas, { x: 5, y: 47, width: 64, height: 1 }, LACQUER[4]);
  fillRect(canvas, { x: 28, y: 50, width: 16, height: 1 }, GOLD[2]);
  [8, 36, 63].forEach((x) => {
    fillRect(canvas, { x, y: 54, width: 4, height: 10 }, LACQUER[2]);
    fillRect(canvas, { x, y: 62, width: 4, height: 2 }, GOLD[2]);
  });
  return finish(canvas, INK, { height: 5 });
}

function drawStool() {
  const canvas = createCanvas(24, 24);
  paintBlock(canvas, { x: 3, y: 8, width: 17, top: 6, front: 3 }, BLUE);
  [4, 16].forEach((x) => fillRect(canvas, { x, y: 17, width: 3, height: 4 }, LACQUER[2]));
  return finish(canvas, INK, { lift: 3, height: 3 });
}

const GARCHOMP = [
  '......l..........h......',
  '.....lm.........hm......',
  '.....lmm..ll...hmm......',
  '......lmmlmmm.hmm.......',
  '.......lmmmmmmmm........',
  '...ll..lmymmmmyd........',
  '..lmm..lmmmmmmmd...ll...',
  '.lmmmm..lwwwwmd...lmmm..',
  '.lmmmmm..lmmmd...lmmmmd.',
  'lmmmmmmmlmmmmmdlmmmmmmd.',
  'lmmd.mmmmmrrmmmmmmm.dmd.',
  'lmd...lmmrrrrmmmmd...dd.',
  'ld....lmmryyrmmmd.....d.',
  'l......lmryyrmmd......d.',
  '........mrrrrmd.........',
  '.......lmmrrmmmd........',
  '......lmmmmmmmmmd.......',
  '......lmmmddlmmmd.......',
  '......lmmd..lmmmd.......',
  '.....lmmd....lmmd.......',
  '.....wwmd....wwmd.......',
];

function drawStatue(ramp) {
  const canvas = createCanvas(36, 58);
  paintBlock(canvas, { x: 3, y: 40, width: 29, top: 5, front: 8 }, MARBLE);
  fillRect(canvas, { x: 5, y: 47, width: 25, height: 3 }, GOLD[2]);
  const eachCell = {
    l: ramp[4],
    h: ramp[4],
    m: ramp[2],
    d: ramp[1],
    r: ramp[1],
    y: ramp[3],
    w: ramp[4],
  };
  GARCHOMP.forEach((row, dy) =>
    [...row].forEach((cell, dx) => {
      if (cell !== '.')
        fillRect(
          canvas,
          { x: 5 + dx, y: 1 + Math.round(dy * 1.95), width: 1, height: 2 },
          eachCell[cell],
        );
    }),
  );
  return finish(canvas, INK, { height: 4 });
}

const CROSS = 240;
const CROSS_HEIGHT = 144;

function championMotif(dx, dy) {
  const reach = Math.hypot(dx, dy * 1.25);
  if (Math.abs(reach - 58) < 1.2 || Math.abs(reach - 52) < 0.7) return GOLD[2];
  const angle = Math.atan2(dy, dx);
  const star = 30 + Math.cos(angle * 8) * 16;
  if (reach < 52 && Math.abs(reach - star) < 1.4) return GOLD[3];
  if (reach < star && reach < 12) return BLUE[4];
  const corner = Math.abs(dx) / (CROSS / 2) + Math.abs(dy) / (CROSS_HEIGHT / 2);
  return Math.abs(corner - 1.55) < 0.02 ? GOLD[1] : undefined;
}

function drawCarpet() {
  return drawRug({
    width: CROSS,
    height: CROSS_HEIGHT,
    field: BLUE.slice(0, 4),
    trim: [GOLD[1], GOLD[3]],
    ink: INK,
    motif: championMotif,
  });
}

function drawStainedGlass(frame) {
  const canvas = createCanvas(32, 34);
  eachPixel({ x: 2, y: 1, width: 28, height: 30 }, (x, y, column, row) => {
    const arch = row < 12 && Math.hypot(column - 13.5, row - 13) > 14;
    if (arch) return;
    const isEdge =
      column < 2 ||
      column > 25 ||
      row > 27 ||
      (Math.hypot(column - 13.5, row - 13) > 12.4 && row < 12);
    if (isEdge) return canvas.set(x, y, GOLD[row < 6 ? 3 : 2]);
    const angle = Math.atan2(row - 14, column - 13.5);
    const wedge = Math.floor(((angle + Math.PI) / (Math.PI * 2)) * 8);
    const ring = Math.floor(Math.hypot(column - 13.5, row - 14) / 5);
    const isLead =
      Math.abs(Math.sin(angle * 4)) < 0.14 ||
      Math.abs((Math.hypot(column - 13.5, row - 14) % 5) - 0.2) < 0.5;
    const pane = GLASS[(wedge + ring * 2) % GLASS.length];
    canvas.set(x, y, isLead ? INK : pane, frame === 1 && (wedge + ring) % 3 === 0 ? 215 : 255);
  });
  return outline(canvas, INK);
}

function drawLightShaft() {
  const canvas = createCanvas(64, 48);
  eachPixel({ width: 64, height: 48 }, (x, y) => {
    const middle = 24 + y * 0.35;
    const half = 11 + y * 0.18;
    const across = (x - middle) / half;
    if (Math.abs(across) > 1) return;
    const pane = GLASS[Math.floor((across + 1) * 3 + Math.floor(y / 12)) % GLASS.length];
    canvas.set(x, y, pane, Math.round(46 * (1 - y / 60) * (1 - Math.abs(across) * 0.4)));
  });
  return canvas;
}

function drawTrophy() {
  const canvas = createCanvas(24, 42);
  paintBlock(canvas, { x: 3, y: 26, width: 17, top: 4, front: 8 }, MARBLE);
  [6, 6, 6, 5, 5, 4, 2, 1, 1, 1, 3, 4].forEach((half, row) =>
    eachPixel({ x: 11 - half, y: 14 + row, width: half * 2 + 1, height: 1 }, (x, y, column) =>
      canvas.set(x, y, toneAt(GOLD, 0.85 - (column / (half * 2 + 1)) * 0.6)),
    ),
  );
  [3, 19].forEach((x) => fillRect(canvas, { x, y: 15, width: 1, height: 4 }, GOLD[2]));
  return finish(canvas, INK, { height: 3 });
}

function drawVase() {
  const canvas = createCanvas(24, 42);
  paintColumn(canvas, { x: 6, y: 22, width: 11, height: 14 }, { ramp: BLUE, flutes: 0 });
  fillRect(canvas, { x: 6, y: 26, width: 11, height: 1 }, GOLD[2]);
  fillRect(canvas, { x: 5, y: 21, width: 13, height: 2 }, GOLD[3]);
  [
    [6, 12],
    [12, 8],
    [17, 13],
    [11, 15],
  ].forEach(([x, y]) => {
    line(canvas, { x, y }, { x: 11, y: 21 }, LEAF[1]);
    drawRows(canvas, { x: x - 2, y: y - 2 }, ['.pp.', 'plhp', 'phlp', '.pp.'], {
      p: GRACIDEA[1],
      l: GRACIDEA[2],
      h: 0xfff3b0,
    });
  });
  return finish(canvas, INK, { height: 3 });
}

export function drawChampion() {
  return composeBiome({
    id: 'champion',
    edges: 'straight',
    floor: drawSlabs({ ramp: MARBLE, joint: VEIN, seed: 2811, width: 32, height: 32, wear: 0.26 }),
    path: drawSlabs({ ramp: BLUE, joint: BLUE[0], seed: 2812, width: 64, height: 64, wear: 0.14 }),
    wall: drawWallTile(CAP),
    passage: [INK, CAP[0], CAP[1], BLUE[0]],
    gate: { ramp: GOLD, band: [BLUE[1], BLUE[3], BLUE[4]], ink: INK },
    breakable: drawUrn({ ramp: IVORY, ink: INK, band: GOLD[2] }),
    frame: drawMasonryFrame({
      ramp: BRICK,
      cap: CAP,
      joint: BRICK[0],
      ink: INK,
      trim: GOLD[2],
      post: GOLD,
      seed: 2813,
      brick: { width: 28, height: 15 },
    }),
    hazard: {
      frameMs: 240,
      bank: 9,
      frames: framesOf(LIQUID_FRAMES, (frame) =>
        drawChasm(frame, { ramp: PIT, mist: 0x2a2f66, glow: [GOLD[1], GOLD[4]] }),
      ),
    },
    props: {
      piano: tall(4, 2, drawPiano()),
      stool: tall(1, 1, drawStool()),
      garchomp: tall(2, 1, drawStatue(IVORY)),
      goldGarchomp: tall(2, 1, drawStatue(GOLD)),
      trophy: tall(1, 1, drawTrophy()),
      vase: tall(1, 1, drawVase()),
      pillar: tall(1, 1, drawPillar({ ramp: IVORY, ink: INK, seed: 4 })),
      candelabra: tall(
        1,
        1,
        framesOf(4, (frame) => drawPost({ ramp: GOLD, ink: INK, light: LAMP, frame })),
        { frameMs: 260 },
      ),
      carpet: flat(15, 9, drawCarpet()),
      lightShaft: flat(4, 3, drawLightShaft()),
      gracidea: flat(
        1,
        1,
        framesOf(2, (frame) =>
          drawBlossoms(frame, { petals: GRACIDEA, heart: 0xfff3b0, stem: LEAF, seed: 2814 }),
        ),
        { frameMs: 700 },
      ),
      window: onWall(2, 1, framesOf(2, drawStainedGlass), { frameMs: 1100, drop: 6 }),
      banner: onWall(1, 1, drawBanner({ cloth: BLUE, trim: GOLD[2], ink: INK, rod: GOLD[3] }), {
        drop: 10,
      }),
    },
  });
}
