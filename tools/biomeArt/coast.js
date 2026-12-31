import { createCanvas, fillEllipse, fillRect, line, outline } from '../capsuleArt/pixelCanvas.js';
import { drawRows, eachPixel, hash, toneAt } from './brush.js';
import { composeBiome, flat, framesOf, onWall, tall } from './kit/biome.js';
import { SWAY, drawPalm } from './kit/flora.js';
import { drawNaturalFrame, strataFace } from './kit/frames.js';
import { drawDunes, drawSoil, scatter } from './kit/ground.js';
import { drawJoined } from './kit/joined.js';
import { LIQUID_FRAMES, drawWaves } from './kit/liquid.js';
import { castShadow, drawBoulder, paintRock } from './kit/rock.js';
import { drawCrate } from './kit/stone.js';

const INK = 0x20303a;
const SAND = [0xd9b777, 0xe4c687, 0xecd298, 0xf3deab, 0xfaecc6];
const WET = [0xa98457, 0xb79264, 0xc4a071, 0xd0af80, 0xdebf92];
const SEA = [0x14679a, 0x1b80b2, 0x279ac6, 0x4bbad6, 0x9be4e6, 0xf2fffb];
const ROCK = [0x5d5248, 0x7f7060, 0xa28f78, 0xc2ae90, 0xe0cfae];
const LEAF = [0x1b4d38, 0x276a41, 0x378a4a, 0x54a753, 0x86c763, 0xc3e88a];
const BARK = [0x4b3222, 0x6d4a30, 0x926842, 0xb58a58, 0xd4ae77];
const CORAL = [0x8d2f4f, 0xc9486a, 0xef7a86, 0xfcb3a8];
const SAIL = [0xb9c7cc, 0xe3ebe8, 0xffffff];
const METAL = [0x4b5560, 0x7c8894, 0xc3ccd2];

const STAR = ['..h..', '..m..', 'hmmmh', '.mmm.', '.m.m.'];
const SHELL = ['.hmh.', 'hmhmh', 'mhmhm', '.dmd.'];
const SPIRAL = ['.hh.', 'hmdh', 'hddm', '.mm.'];

function drawShells() {
  const canvas = createCanvas(16, 16);
  drawRows(canvas, { x: 1, y: 2 }, STAR, { h: 0xffb27a, m: 0xf0853f });
  drawRows(canvas, { x: 9, y: 6 }, SHELL, { h: 0xffffff, m: CORAL[3], d: CORAL[2] });
  drawRows(canvas, { x: 3, y: 10 }, SPIRAL, { h: SAND[4], m: BARK[4], d: BARK[2] });
  return outline(canvas, WET[0]);
}

function drawCoral(frame) {
  const canvas = createCanvas(24, 26);
  const branches = [
    [12, 22, 12, 4],
    [12, 16, 5, 8],
    [12, 14, 19, 6],
    [8, 12, 7, 5],
    [16, 11, 21, 12],
    [12, 20, 4, 16],
  ];
  branches.forEach(([x, y, tx, ty], index) => {
    const lean = SWAY[(frame + index) % 4] * 0.4;
    [0, 1, 2].forEach((side) =>
      line(canvas, { x: x + side, y }, { x: tx + side + lean, y: ty }, CORAL[2 - side]),
    );
    fillEllipse(canvas, { x: Math.round(tx + 1 + lean), y: ty, radiusX: 1 }, (px, py) =>
      canvas.set(px, py, CORAL[3]),
    );
  });
  outline(canvas, INK);
  return castShadow(canvas, INK, { lift: 3, reach: 0.4, height: 2 });
}

function drawBoat() {
  const canvas = createCanvas(56, 58);
  for (let row = 0; row < 15; row += 1) {
    const half = 25 - row * row * 0.045 - row * 0.3;
    eachPixel(
      { x: Math.round(28 - half), y: 38 + row, width: Math.round(half * 2), height: 1 },
      (x, y) => {
        const stripe = row < 2 ? SAIL[2] : row < 5 ? 0x2f7fb0 : BARK[row % 4 === 0 ? 1 : 2];
        canvas.set(x, y, stripe);
      },
    );
  }
  fillEllipse(canvas, { x: 28, y: 38, radiusX: 22, radiusY: 3 }, (x, y) =>
    canvas.set(x, y, BARK[0]),
  );
  fillRect(canvas, { x: 26, y: 4, width: 3, height: 34 }, BARK[3]);
  for (let row = 0; row < 26; row += 1) {
    const wide = 4 + row * 0.72;
    eachPixel({ x: 30, y: 6 + row, width: Math.round(wide), height: 1 }, (x, y, column) => {
      const isBand = row > 13 && row < 18;
      canvas.set(x, y, isBand ? CORAL[1] : SAIL[column < wide * 0.6 ? 2 : 1]);
    });
    if (row > 6 && row < 25) {
      const jib = Math.round((row - 6) * 0.7);
      fillRect(
        canvas,
        { x: 25 - jib, y: 6 + row, width: jib, height: 1 },
        SAIL[row % 6 === 0 ? 0 : 1],
      );
    }
  }
  outline(canvas, INK);
  return castShadow(canvas, INK, { lift: 5, reach: 0.46, height: 5 });
}

function drawParasol() {
  const canvas = createCanvas(36, 42);
  fillRect(canvas, { x: 17, y: 12, width: 2, height: 26 }, SAIL[1]);
  fillEllipse(canvas, { x: 17, y: 14, radiusX: 16, radiusY: 11 }, (x, y, nx, ny) => {
    if (ny > 0.25) return;
    const wedge = Math.floor((nx / Math.sqrt(1.05 - ny * ny * 0.9) + 1) * 3.5);
    const base = wedge % 2 === 0 ? [CORAL[1], CORAL[2]] : [SAIL[1], SAIL[2]];
    canvas.set(x, y, base[nx < 0.1 ? 1 : 0]);
  });
  fillRect(canvas, { x: 17, y: 1, width: 2, height: 2 }, 0xf6cf5a);
  outline(canvas, INK);
  return castShadow(canvas, INK, { lift: 4, reach: 0.42, height: 4 });
}

function drawCastle() {
  const canvas = createCanvas(36, 36);
  const towers = [
    { x: 3, y: 14, width: 9, height: 18 },
    { x: 24, y: 14, width: 9, height: 18 },
    { x: 11, y: 20, width: 14, height: 12 },
    { x: 13, y: 7, width: 10, height: 15 },
  ];
  towers.forEach(({ x, y, width, height }) => {
    eachPixel({ x, y, width, height }, (px, py, column) => {
      const grain = (hash(px, py, 601) - 0.5) * 0.18;
      canvas.set(px, py, toneAt(WET.concat(SAND[2]), 0.85 - (column / width) * 0.65 + grain));
    });
    for (let notch = 0; notch < width; notch += 4) {
      fillRect(canvas, { x: x + notch, y: y - 2, width: 2, height: 2 }, SAND[3]);
    }
  });
  fillEllipse(canvas, { x: 18, y: 29, radiusX: 2, radiusY: 3 }, (x, y) => canvas.set(x, y, WET[0]));
  fillRect(canvas, { x: 18, y: 0, width: 1, height: 6 }, BARK[1]);
  fillRect(canvas, { x: 19, y: 0, width: 5, height: 3 }, CORAL[1]);
  outline(canvas, 0x6d4d2f);
  return castShadow(canvas, INK, { lift: 4, reach: 0.48, height: 4 });
}

function drawPier() {
  const canvas = createCanvas(48, 56);
  [2, 42].forEach((x) =>
    [0, 24, 46].forEach((y) => fillRect(canvas, { x, y, width: 4, height: 10 }, BARK[1])),
  );
  eachPixel({ x: 3, y: 1, width: 42, height: 52 }, (x, y, column, row) => {
    const seam = row % 6 === 5;
    const grain = hash(Math.floor(x / 5), y, 611) > 0.8 ? -0.18 : 0;
    const own = (hash(Math.floor(row / 6), 0, 612) - 0.5) * 0.3;
    canvas.set(x, y, seam ? INK : toneAt(BARK, 0.6 + own + grain + (row % 6 === 0 ? 0.16 : 0)));
  });
  [3, 44].forEach((x) => fillRect(canvas, { x, y: 1, width: 1, height: 52 }, INK));
  return canvas;
}

function drawNet() {
  const canvas = createCanvas(32, 24);
  eachPixel({ width: 32, height: 20 }, (x, y) => {
    const sag = Math.sin((x / 32) * Math.PI) * 6 + 10;
    if (y > sag) return;
    if ((x + y) % 5 === 0 || (x - y + 40) % 5 === 0 || y === 0) canvas.set(x, y, SAND[1]);
  });
  drawRows(canvas, { x: 9, y: 6 }, STAR, { h: 0xffb27a, m: 0xf0853f });
  fillEllipse(canvas, { x: 23, y: 7, radiusX: 2 }, (x, y, nx) =>
    canvas.set(x, y, nx < 0 ? CORAL[2] : CORAL[1]),
  );
  return canvas;
}

const REEF = {
  rise: 9,
  ink: INK,
  lit: ROCK[4],
  lip: ROCK[1],
  top: (x, y) => ROCK[hash(x >> 1, y >> 1, 621) > 0.6 ? 3 : 2],
  face: (x, row) =>
    row > 6 && hash(x, row, 622) > 0.4 ? LEAF[2] : ROCK[hash(x >> 1, row >> 1, 623) > 0.5 ? 1 : 0],
};

export function drawCoast() {
  const floor = drawDunes({ ramp: SAND.slice(0, 4), seed: 631 });
  scatter(floor, {
    count: 5,
    shapes: [['.h', 'hm']],
    colors: { h: 0xffffff, m: CORAL[3] },
    seed: 632,
  });
  const path = drawSoil({
    ramp: WET.slice(1),
    seed: 641,
    contrast: 0.5,
    details: [{ count: 8, shapes: [['h.', '.h'], ['hh']], colors: { h: WET[0] } }],
  });
  const wall = createCanvas(16, 16);
  paintRock(wall, [{ x: 8, y: 8, radius: 16 }], { ramp: ROCK, seed: 651 });
  return composeBiome({
    id: 'coast',
    edges: 'organic',
    floor,
    path,
    wall,
    passage: [INK, ROCK[0], WET[0], WET[1]],
    gate: { ramp: BARK, band: METAL, ink: INK },
    breakable: drawCrate({ ramp: BARK, ink: INK, metal: METAL[1] }),
    frame: drawNaturalFrame({
      ink: INK,
      seed: 652,
      post: BARK,
      rim: { step: 14, size: 13 },
      paintFace: strataFace({ ramp: ROCK, ink: INK, seed: 653 }),
      paintMass: (canvas, clumps) => paintRock(canvas, clumps, { ramp: ROCK, seed: 654 }),
    }),
    hazard: {
      frameMs: 170,
      bank: 1,
      foam: SEA[5],
      frames: framesOf(LIQUID_FRAMES, (frame) => drawWaves(frame, { ramp: SEA, seed: 55 })),
    },
    props: {
      palm: tall(
        2,
        1,
        framesOf(4, (frame) =>
          drawPalm(frame, { leaves: LEAF, bark: BARK, ink: INK, fruit: [BARK[0], BARK[2]] }),
        ),
        { frameMs: 400 },
      ),
      boat: tall(3, 1, drawBoat()),
      parasol: tall(1, 1, drawParasol()),
      castle: tall(2, 1, drawCastle()),
      coral: tall(1, 1, framesOf(4, drawCoral), { frameMs: 420 }),
      rock: tall(1, 1, drawBoulder({ ramp: ROCK, ink: INK, seed: 661 })),
      bigRock: tall(2, 2, drawBoulder({ ramp: ROCK, ink: INK, seed: 662 }, 2)),
      reef: tall(1, 1, drawJoined(REEF), { joins: [] }),
      shells: flat(1, 1, drawShells()),
      pier: flat(3, 3, drawPier(), { spansHazard: true, drop: 4 }),
      net: onWall(2, 1, drawNet(), { drop: 8 }),
    },
  });
}
