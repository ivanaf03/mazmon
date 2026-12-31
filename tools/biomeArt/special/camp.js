import {
  createCanvas,
  fillEllipse,
  fillRect,
  line,
  outline,
} from '../../capsuleArt/pixelCanvas.js';
import { drawRows, eachPixel, hash, toneAt } from '../brush.js';
import { paintFoliage } from '../foliage.js';
import { composeBiome, flat, framesOf, tall } from '../kit/biome.js';
import { drawPost, drawRug, drawWallTile, finish, paintBlock } from '../kit/decor.js';
import { FLAME_FRAMES, paintFlame, paintGlow } from '../kit/fire.js';
import { drawBlades, drawBlossoms, drawPine } from '../kit/flora.js';
import { drawNaturalFrame, trunkFace } from '../kit/frames.js';
import { PEBBLES, TUFTS, drawSoil } from '../kit/ground.js';
import { LIQUID_FRAMES, drawWaves } from '../kit/liquid.js';
import { castShadow, drawBoulder } from '../kit/rock.js';
import { drawCrate } from '../kit/stone.js';

const INK = 0x1b1a22;
const GRASS = [0x35603f, 0x3f7046, 0x4b814c, 0x5a9254, 0x74a963];
const DIRT = [0x6f5138, 0x826244, 0x957352, 0xa88662, 0xc2a27c];
const LEAF = [0x173629, 0x214a33, 0x2f623d, 0x427b49, 0x5e9857, 0x86b86b];
const BARK = [0x33231d, 0x4b332a, 0x664739, 0x85604b, 0xa88465];
const CANVAS = [0x9a3f2e, 0xbd5638, 0xda7546, 0xee9a5f, 0xfcc58c];
const SAIL = [0x8b7a5d, 0xb3a07c, 0xd4c39d, 0xeddfbd, 0xfcf6df];
const ROCK = [0x44464f, 0x5e616b, 0x7c808a, 0x9ea2a9, 0xc6c9cb];
const IRON = [0x2a2a33, 0x44444f, 0x64646f, 0x8c8c96, 0xb9b9c0];
const LAMP = [0xb8641f, 0xf09a34, 0xffc95c, 0xfff0b8];
const LAKE = [0x2b5f8f, 0x3a7dab, 0x4c9cc3, 0x78bfd7, 0xc9eef2];
const BLUE = [0x27416f, 0x35598f, 0x4675ae, 0x6b9bcb, 0xa5c8e4];

function drawTent() {
  const canvas = createCanvas(60, 58);
  for (let row = 0; row < 44; row += 1) {
    const half = 3 + row * 0.58;
    for (let dx = -half; dx <= half; dx += 1) {
      const isDoor = Math.abs(dx) < (row - 14) * 0.32;
      const isFlap = Math.abs(dx) < (row - 14) * 0.32 + 3 && row > 13;
      const seam = Math.abs(Math.abs(dx) - half * 0.66) < 0.7 ? -0.2 : 0;
      const fold = Math.sin(dx * 0.7 + row * 0.12) * 0.06;
      const cloth = toneAt(CANVAS, 0.66 - (dx / half) * 0.26 - row * 0.004 + seam + fold);
      const inside = toneAt([INK, BARK[0], BARK[1]], (row - 14) / 34);
      canvas.set(29 + dx, 7 + row, isDoor ? inside : isFlap ? SAIL[dx < 0 ? 4 : 2] : cloth);
    }
  }
  [-1, 1].forEach((side) => line(canvas, { x: 29, y: 10 }, { x: 29 + side * 4, y: 2 }, BARK[4]));
  fillRect(canvas, { x: 3, y: 49, width: 53, height: 2 }, CANVAS[0]);
  fillEllipse(canvas, { x: 29, y: 17, radiusX: 3 }, (x, y, nx) =>
    canvas.set(x, y, nx < 0 ? SAIL[4] : SAIL[3]),
  );
  return finish(canvas, INK, { lift: 6, reach: 0.48, height: 5 });
}

function drawCampfire(frame) {
  const canvas = createCanvas(56, 52);
  [
    [17, 40, 38, 34],
    [18, 34, 38, 41],
  ].forEach(([x, y, toX, toY], index) =>
    [0, 1, 2, 3].forEach((thick) =>
      line(canvas, { x, y: y + thick }, { x: toX, y: toY + thick }, BARK[4 - thick - (index % 2)]),
    ),
  );
  for (let stone = 0; stone < 10; stone += 1) {
    const angle = (stone / 10) * Math.PI * 2;
    const spot = {
      x: Math.round(28 + Math.cos(angle) * 15),
      y: Math.round(40 + Math.sin(angle) * 7),
    };
    fillEllipse(canvas, { ...spot, radiusX: 3, radiusY: 2 }, (x, y, nx, ny) =>
      canvas.set(x, y, toneAt(ROCK, 0.6 - (nx + ny) * 0.3)),
    );
  }
  outline(canvas, INK);
  paintFlame(canvas, { x: 28, y: 39, width: 19, height: 25 }, { frame });
  paintGlow(canvas, { x: 28, y: 28, radius: 24 }, { color: LAMP[1], frame, alpha: 34 });
  return canvas;
}

function drawLogBench() {
  const canvas = createCanvas(36, 26);
  eachPixel({ x: 2, y: 7, width: 31, height: 11 }, (x, y, column, row) => {
    const groove = hash(column >> 2, row, 2011) > 0.75 ? -0.18 : 0;
    canvas.set(x, y, toneAt(BARK, 0.9 - row * 0.075 + groove));
  });
  fillEllipse(canvas, { x: 31, y: 12, radiusX: 3, radiusY: 5 }, (x, y, nx, ny) =>
    canvas.set(x, y, DIRT[Math.hypot(nx, ny) > 0.6 ? 2 : 4]),
  );
  fillRect(canvas, { x: 6, y: 18, width: 4, height: 3 }, BARK[1]);
  fillRect(canvas, { x: 24, y: 18, width: 4, height: 3 }, BARK[1]);
  return finish(canvas, INK, { height: 3 });
}

function drawBackpack() {
  const canvas = createCanvas(24, 30);
  paintBlock(canvas, { x: 4, y: 9, width: 15, top: 3, front: 14 }, BLUE);
  fillEllipse(canvas, { x: 11, y: 7, radiusX: 8, radiusY: 3 }, (x, y, nx, ny) =>
    canvas.set(x, y, toneAt(SAIL, 0.6 - (nx + ny) * 0.25)),
  );
  fillRect(canvas, { x: 7, y: 17, width: 9, height: 6 }, BLUE[1]);
  fillRect(canvas, { x: 7, y: 17, width: 9, height: 1 }, BLUE[4]);
  [6, 16].forEach((x) => fillRect(canvas, { x, y: 5, width: 1, height: 12 }, BARK[2]));
  canvas.set(11, 19, LAMP[2]);
  return finish(canvas, INK, { height: 3 });
}

function drawSignpost() {
  const canvas = createCanvas(34, 44);
  fillRect(canvas, { x: 15, y: 4, width: 4, height: 36 }, BARK[2]);
  fillRect(canvas, { x: 15, y: 4, width: 1, height: 36 }, BARK[4]);
  [
    { x: 6, y: 8, tip: 1 },
    { x: 4, y: 19, tip: -1 },
  ].forEach(({ x, y, tip }) => {
    for (let row = 0; row < 8; row += 1) {
      const cut = Math.round(Math.abs(row - 3.5));
      const from = tip < 0 ? x + cut : x;
      const wide = 24 - cut;
      fillRect(canvas, { x: from, y: y + row, width: wide, height: 1 }, row ? DIRT[2] : DIRT[4]);
    }
    fillRect(canvas, { x: x + 6, y: y + 3, width: 11, height: 1 }, BARK[1]);
    fillRect(canvas, { x: x + 8, y: y + 5, width: 7, height: 1 }, BARK[1]);
  });
  return finish(canvas, INK, { reach: 0.24, height: 3 });
}

function drawMapTable() {
  const canvas = createCanvas(38, 36);
  paintBlock(canvas, { x: 2, y: 8, width: 33, top: 14, front: 4 }, BARK);
  [4, 30].forEach((x) => fillRect(canvas, { x, y: 26, width: 3, height: 6 }, BARK[1]));
  eachPixel({ x: 6, y: 9, width: 22, height: 11 }, (x, y, column, row) => {
    const isLand = Math.sin(column * 0.6) + Math.cos(row * 0.9 + column * 0.2) > 0.7;
    canvas.set(x, y, isLand ? GRASS[4] : row === 10 ? SAIL[1] : SAIL[3]);
  });
  line(canvas, { x: 9, y: 17 }, { x: 22, y: 12 }, CANVAS[1]);
  fillRect(canvas, { x: 22, y: 10, width: 2, height: 2 }, CANVAS[1]);
  fillRect(canvas, { x: 30, y: 5, width: 3, height: 6 }, LAMP[2]);
  canvas.set(31, 4, LAMP[3]);
  return finish(canvas, INK, { height: 3 });
}

function checkered(x, y) {
  const odd = (Math.floor((x + 64) / 6) + Math.floor((y + 64) / 6)) % 2;
  return odd ? CANVAS[2] : SAIL[4];
}

const LUNCH = ['.rr..bb.', 'rrRrbbBb', 'rrrrbbbb', '.rr..bb.'];

function drawPicnic() {
  const canvas = drawRug({
    width: 62,
    height: 46,
    field: SAIL,
    trim: [CANVAS[0], CANVAS[1]],
    ink: INK,
    motif: checkered,
  });
  drawRows(canvas, { x: 14, y: 14 }, LUNCH, { r: CANVAS[1], R: SAIL[4], b: BLUE[2], B: BLUE[4] });
  fillEllipse(canvas, { x: 43, y: 28, radiusX: 7, radiusY: 5 }, (x, y, nx, ny) =>
    canvas.set(x, y, Math.hypot(nx, ny) > 0.75 ? ROCK[4] : LAMP[2]),
  );
  return canvas;
}

function drawBedroll() {
  const canvas = createCanvas(20, 34);
  eachPixel({ x: 2, y: 3, width: 16, height: 27 }, (x, y, column, row) => {
    const quilt = (row - 9) % 5 === 0 ? -0.2 : 0;
    canvas.set(x, y, toneAt(row < 8 ? SAIL : BLUE, 0.68 - (column / 16) * 0.35 + quilt));
  });
  fillRect(canvas, { x: 2, y: 11, width: 16, height: 2 }, BLUE[4]);
  return outline(canvas, INK);
}

export function drawCamp() {
  const pine = { crown: LEAF, bark: BARK, ink: INK };
  return composeBiome({
    id: 'camp',
    edges: 'organic',
    floor: drawSoil({
      ramp: GRASS,
      seed: 2001,
      details: [{ count: 8, shapes: TUFTS, colors: { h: GRASS[4], m: GRASS[3], d: GRASS[0] } }],
    }),
    path: drawSoil({
      ramp: DIRT,
      seed: 2002,
      contrast: 0.5,
      details: [{ count: 6, shapes: PEBBLES, colors: { h: DIRT[4], m: DIRT[3], d: DIRT[0] } }],
    }),
    wall: drawWallTile(LEAF),
    passage: [INK, LEAF[0], LEAF[1], DIRT[0]],
    gate: { ramp: BARK, band: [LAMP[0], LAMP[1], LAMP[2]], ink: INK },
    breakable: drawCrate({ ramp: BARK, ink: INK, metal: IRON[4] }),
    frame: drawNaturalFrame({
      paintFace: trunkFace({ ramp: BARK, ink: LEAF[0], seed: 2003 }),
      paintMass: (canvas, clumps) => paintFoliage(canvas, clumps, { ramp: LEAF, seed: 2004 }),
      ink: INK,
      post: BARK,
      seed: 2005,
    }),
    hazard: {
      frameMs: 220,
      bank: 6,
      frames: framesOf(LIQUID_FRAMES, (frame) => drawWaves(frame, { ramp: LAKE })),
    },
    props: {
      tent: tall(3, 2, drawTent()),
      campfire: tall(1, 1, framesOf(FLAME_FRAMES, drawCampfire), { frameMs: 120 }),
      logBench: tall(2, 1, drawLogBench()),
      backpack: tall(1, 1, drawBackpack()),
      signpost: tall(1, 1, drawSignpost()),
      mapTable: tall(2, 1, drawMapTable()),
      lantern: tall(
        1,
        1,
        framesOf(4, (frame) => drawPost({ ramp: BARK, ink: INK, light: LAMP, frame })),
        { frameMs: 260 },
      ),
      pine: tall(
        1,
        1,
        framesOf(4, (frame) => drawPine(frame, { ...pine, seed: 2011 })),
        { frameMs: 420 },
      ),
      boulder: tall(1, 1, drawBoulder({ ramp: ROCK, ink: INK, seed: 2012 })),
      picnic: flat(4, 3, drawPicnic()),
      bedroll: flat(1, 2, castShadow(drawBedroll(), INK, { lift: 3, reach: 0.44, height: 2 })),
      blades: flat(
        1,
        1,
        framesOf(4, (frame) => drawBlades(frame, { colors: GRASS.slice(1, 4), seed: 2013 })),
        { frameMs: 380 },
      ),
      flowers: flat(
        1,
        1,
        framesOf(2, (frame) =>
          drawBlossoms(frame, {
            petals: [SAIL[4], LAMP[2], CANVAS[3]],
            heart: LAMP[1],
            stem: GRASS,
            seed: 2014,
          }),
        ),
        { frameMs: 700 },
      ),
    },
  });
}
