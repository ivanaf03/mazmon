import {
  createCanvas,
  fillEllipse,
  fillRect,
  line,
  outline,
} from '../../capsuleArt/pixelCanvas.js';
import { drawRows, eachPixel, hash, toneAt } from '../brush.js';
import { paintFoliage } from '../foliage.js';
import { composeBiome, flat, framesOf, onWall, tall } from '../kit/biome.js';
import { drawBanner, drawPost, drawWallTile, finish, paintBlock } from '../kit/decor.js';
import { drawMasonryFrame } from '../kit/frames.js';
import { BLOCK, drawSlabs } from '../kit/ground.js';
import { LIQUID_FRAMES, drawWaves } from '../kit/liquid.js';
import { drawCrate, drawPillar, paintColumn } from '../kit/stone.js';

const INK = 0x1c1518;
const DECK = [0x7a4a2b, 0x915b35, 0xa86d41, 0xbf8250, 0xd9a06b];
const SEAM = 0x57331f;
const STRAW = [0x8f9750, 0xa1a85b, 0xb3b968, 0xc5c978, 0xdbdc96];
const HEM = [0x1f3b34, 0x2d5447, 0x3f705d];
const TIMBER = [0x35201c, 0x4d2e26, 0x684134, 0x875846, 0xad7a60];
const PAPER = [0xb59d76, 0xdcc79b, 0xf3e6c2, 0xfcf6e0];
const ROOF = [0x232634, 0x303446, 0x41465b, 0x565c73, 0x7b8196];
const RED = [0x6f1a1f, 0x9c2526, 0xc93a33, 0xe8644f, 0xf9a188];
const GOLD = [0x8a5a1b, 0xc18a2c, 0xecbb48, 0xfce08a, 0xfff6cf];
const STEEL = [0x3d424f, 0x5f6675, 0x8a919e, 0xb9bfc8, 0xeef1f4];
const LEAF = [0x1b3f2b, 0x27583a, 0x38744a, 0x54955c, 0x7cb676, 0xa9d597];
const LAMP = [0xa9361f, 0xe35a2c, 0xff9a4d, 0xffe0a0];
const POND = [0x2b6470, 0x3a828c, 0x55a3a8, 0x8bcac6, 0xe3f7ef];

function drawTatami() {
  const canvas = createCanvas(BLOCK, BLOCK);
  eachPixel({ width: BLOCK, height: BLOCK }, (x, y) => {
    const isOffset = Math.floor(y / 32) % 2 === 1;
    const column = (x + (isOffset ? 32 : 0)) % BLOCK;
    const row = y % 32;
    if (row < 2 || row > 29) return canvas.set(x, y, HEM[row === 1 || row === 30 ? 2 : 1]);
    if (column === 0) return canvas.set(x, y, HEM[0]);
    const weave = (x + y) % 2 === 0 ? 0.05 : -0.05;
    const reed = (hash(x >> 3, y, 2701) - 0.5) * 0.22;
    canvas.set(x, y, toneAt(STRAW, 0.5 + weave + reed));
  });
  return canvas;
}

function drawWeaponRack() {
  const canvas = createCanvas(38, 46);
  [3, 32].forEach((x) =>
    paintColumn(canvas, { x, y: 8, width: 3, height: 33 }, { ramp: TIMBER, flutes: 0 }),
  );
  [12, 22, 32].forEach((y) => fillRect(canvas, { x: 3, y, width: 32, height: 3 }, TIMBER[3]));
  [9, 16, 23, 28].forEach((x, index) => {
    const isSpear = index % 2 === 0;
    line(canvas, { x, y: 4 }, { x, y: 39 }, isSpear ? DECK[4] : STEEL[3]);
    line(canvas, { x: x + 1, y: 4 }, { x: x + 1, y: 39 }, isSpear ? DECK[1] : STEEL[1]);
    fillRect(
      canvas,
      { x, y: isSpear ? 2 : 28, width: 2, height: isSpear ? 6 : 10 },
      isSpear ? STEEL[4] : RED[1],
    );
    if (!isSpear) fillRect(canvas, { x: x - 1, y: 27, width: 4, height: 1 }, GOLD[2]);
  });
  return finish(canvas, INK, { height: 3 });
}

function drawTaiko(frame) {
  const canvas = createCanvas(46, 52);
  [
    [10, 44, 18, 32],
    [35, 44, 27, 32],
  ].forEach(([x, y, toX, toY]) =>
    [0, 1, 2].forEach((thick) =>
      line(canvas, { x: x + thick, y }, { x: toX + thick, y: toY }, TIMBER[4 - thick]),
    ),
  );
  fillRect(canvas, { x: 8, y: 43, width: 30, height: 4 }, TIMBER[2]);
  fillEllipse(canvas, { x: 22, y: 21, radiusX: 18 }, (x, y, nx, ny) => {
    const reach = Math.hypot(nx, ny);
    const angle = Math.atan2(ny, nx);
    const isStud = reach > 0.82 && reach < 0.93 && Math.abs(Math.sin(angle * 9)) < 0.3;
    const color = isStud
      ? GOLD[3]
      : reach > 0.78
        ? toneAt(RED, 0.5 - (nx + ny) * 0.25)
        : toneAt(PAPER, 0.72 - (nx + ny) * 0.15);
    canvas.set(x, y, color);
    const swirl = Math.sin(angle * 3 + reach * 7);
    if (reach < 0.48 && swirl > 0.1) canvas.set(x, y, RED[2]);
  });
  outline(canvas, INK);
  if (frame === 1)
    [-1, 1].forEach((side) =>
      line(canvas, { x: 22 + side * 21, y: 8 }, { x: 22 + side * 18, y: 11 }, GOLD[3]),
    );
  return finish(canvas, INK, { height: 4 });
}

function drawDummy(frame) {
  const canvas = createCanvas(30, 44);
  const lean = [0, 1, 0, -1][frame];
  fillRect(canvas, { x: 9, y: 36, width: 12, height: 3 }, TIMBER[2]);
  paintColumn(canvas, { x: 13, y: 26, width: 4, height: 11 }, { ramp: TIMBER, flutes: 0 });
  paintColumn(canvas, { x: 9 + lean, y: 13, width: 12, height: 15 }, { ramp: GOLD, flutes: 3 });
  [17, 23].forEach((y) => fillRect(canvas, { x: 9 + lean, y, width: 12, height: 1 }, TIMBER[1]));
  fillRect(canvas, { x: 2 + lean, y: 16, width: 26, height: 3 }, TIMBER[3]);
  fillEllipse(canvas, { x: 15 + lean, y: 8, radiusX: 5 }, (x, y, nx, ny) =>
    canvas.set(x, y, toneAt(GOLD, 0.6 - (nx + ny) * 0.25)),
  );
  fillRect(canvas, { x: 10 + lean, y: 6, width: 11, height: 2 }, RED[2]);
  return finish(canvas, INK, { reach: 0.36, height: 3 });
}

function drawBonsai() {
  const canvas = createCanvas(36, 42);
  paintBlock(canvas, { x: 7, y: 30, width: 21, top: 3, front: 5 }, ROOF);
  [
    [17, 30, 14, 24],
    [14, 24, 20, 18],
    [20, 18, 16, 12],
  ].forEach(([x, y, toX, toY]) =>
    [0, 1, 2].forEach((thick) =>
      line(canvas, { x: x + thick, y }, { x: toX + thick, y: toY }, TIMBER[4 - thick]),
    ),
  );
  paintFoliage(
    canvas,
    [
      { x: 9, y: 20, radius: 6 },
      { x: 26, y: 17, radius: 7, front: 0.1 },
      { x: 17, y: 9, radius: 8, front: 0.2, lift: 0.08 },
    ],
    { ramp: LEAF, seed: 2711 },
  );
  return finish(canvas, INK, { height: 3 });
}

function drawBoards() {
  const canvas = createCanvas(38, 34);
  [2, 28].forEach((x) => paintBlock(canvas, { x, y: 16, width: 8, top: 4, front: 9 }, STEEL));
  [0, 1, 2, 3].forEach((board) => {
    fillRect(canvas, { x: 3, y: 14 - board * 3, width: 32, height: 3 }, DECK[board % 2 ? 3 : 4]);
    fillRect(canvas, { x: 3, y: 16 - board * 3, width: 32, height: 1 }, DECK[0]);
  });
  return finish(canvas, INK, { height: 3 });
}

const MAT = { width: 176, height: 112 };
const FIST = [
  '...###.##.##...',
  '..##########...',
  '..#..#..#..##..',
  '..#..#..#..###.',
  '..############.',
  '.#############.',
  '.#...#########.',
  '.############..',
  '..###########..',
  '...#########...',
  '...#########...',
];

function drawMat() {
  const canvas = createCanvas(MAT.width, MAT.height);
  eachPixel(MAT, (x, y) => {
    const edge = Math.min(x, y, MAT.width - 1 - x, MAT.height - 1 - y);
    const seam = (x + 8) % 32 === 0 || (y + 8) % 32 === 0;
    const grain = (hash(x, y, 2712) - 0.5) * 0.12;
    if (edge === 0) return canvas.set(x, y, INK);
    if (edge < 12) return canvas.set(x, y, seam ? RED[0] : toneAt(RED, 0.4 + grain));
    if (edge === 12) return canvas.set(x, y, PAPER[2]);
    canvas.set(x, y, seam ? STRAW[0] : toneAt(STRAW, 0.6 + grain));
  });
  const middle = { x: MAT.width / 2, y: MAT.height / 2 };
  eachPixel(MAT, (x, y) => {
    const reach = Math.hypot(x - middle.x + 0.5, y - middle.y + 0.5);
    if (reach < 36 && reach > 33) canvas.set(x, y, RED[2]);
  });
  FIST.forEach((row, dy) =>
    [...row].forEach((cell, dx) => {
      if (cell === '#')
        fillRect(
          canvas,
          { x: middle.x - 23 + dx * 3, y: middle.y - 17 + dy * 3, width: 3, height: 3 },
          RED[2],
        );
    }),
  );
  [-1, 1].forEach((side) =>
    fillRect(
      canvas,
      { x: middle.x + side * 50 - 2, y: middle.y - 12, width: 4, height: 24 },
      PAPER[3],
    ),
  );
  return canvas;
}

const STROKES = [
  '..#.....',
  '#######.',
  '..#..#..',
  '.#...#..',
  '#######.',
  '..##....',
  '.#..#...',
  '#....##.',
];

function drawScroll() {
  const canvas = createCanvas(16, 28);
  fillRect(canvas, { x: 0, y: 1, width: 16, height: 2 }, TIMBER[3]);
  fillRect(canvas, { x: 2, y: 3, width: 12, height: 20 }, PAPER[2]);
  fillRect(canvas, { x: 2, y: 3, width: 1, height: 20 }, PAPER[3]);
  fillRect(canvas, { x: 1, y: 23, width: 14, height: 2 }, TIMBER[3]);
  drawRows(canvas, { x: 4, y: 7 }, STROKES, { '#': INK });
  fillRect(canvas, { x: 10, y: 18, width: 3, height: 3 }, RED[2]);
  return outline(canvas, INK);
}

export function drawDojo() {
  return composeBiome({
    id: 'dojo',
    edges: 'straight',
    floor: drawSlabs({
      ramp: DECK,
      joint: SEAM,
      seed: 2721,
      width: 32,
      height: 8,
      shift: 16,
      wear: 0.22,
    }),
    path: drawTatami(),
    wall: drawWallTile(ROOF),
    passage: [INK, ROOF[0], ROOF[1], TIMBER[1]],
    gate: { ramp: TIMBER, band: [RED[0], RED[2], GOLD[2]], ink: INK },
    breakable: drawCrate({ ramp: DECK, ink: INK, metal: STEEL[3] }),
    frame: drawMasonryFrame({
      ramp: TIMBER,
      cap: ROOF,
      joint: ROOF[0],
      ink: INK,
      trim: ROOF[4],
      post: RED,
      seed: 2722,
      brick: { width: 40, height: 14 },
      decorate: (canvas) => {
        for (let x = 0; x < canvas.width; x += 1) {
          if (x % 24 < 3) continue;
          fillRect(canvas, { x, y: 18, width: 1, height: 9 }, PAPER[x % 24 === 13 ? 0 : 2]);
        }
      },
    }),
    hazard: {
      frameMs: 240,
      bank: 6,
      frames: framesOf(LIQUID_FRAMES, (frame) => drawWaves(frame, { ramp: POND, seed: 2723 })),
    },
    props: {
      weaponRack: tall(2, 1, drawWeaponRack()),
      taiko: tall(2, 1, framesOf(2, drawTaiko), { frameMs: 800 }),
      dummy: tall(1, 1, framesOf(4, drawDummy), { frameMs: 320 }),
      bonsai: tall(2, 1, drawBonsai()),
      boards: tall(2, 1, drawBoards()),
      pillar: tall(1, 1, drawPillar({ ramp: RED, ink: INK, seed: 6 })),
      lamp: tall(
        1,
        1,
        framesOf(4, (frame) => drawPost({ ramp: TIMBER, ink: INK, light: LAMP, frame })),
        { frameMs: 280 },
      ),
      mat: flat(11, 7, drawMat()),
      scroll: onWall(1, 1, drawScroll(), { drop: 12 }),
      banner: onWall(1, 1, drawBanner({ cloth: RED, trim: GOLD[2], ink: INK, rod: GOLD[3] }), {
        drop: 10,
      }),
    },
  });
}
