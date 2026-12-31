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
import { drawPost, drawRug, drawShelf, drawWallTile, finish, paintBlock } from '../kit/decor.js';
import { FLAME_FRAMES, paintFlame, paintGlow } from '../kit/fire.js';
import { drawMasonryFrame } from '../kit/frames.js';
import { drawSlabs } from '../kit/ground.js';
import { LIQUID_FRAMES, drawWaves } from '../kit/liquid.js';
import { drawCrate, paintColumn } from '../kit/stone.js';

const INK = 0x20151a;
const PLANK = [0x8a5534, 0xa1673f, 0xb67a4c, 0xca9060, 0xe2b384];
const SEAM = 0x643b26;
const TILE = [0xb8a486, 0xcbb899, 0xddcbad, 0xebddc3, 0xfbf3e2];
const PAPER = [0x5e8a86, 0x73a29a, 0x8bb8ac, 0xa6ccbd, 0xcbe4d5];
const CAP = [0x5a3528, 0x724636, 0x8c5a45, 0xa77358, 0xc99a79];
const WOOD = [0x4a281e, 0x673a29, 0x865038, 0xa76b4b, 0xcc9168];
const BRICK = [0x73372c, 0x914a38, 0xb06249, 0xca7f60, 0xe6a987];
const RED = [0x8a1f2a, 0xb92e35, 0xe04b45, 0xf5806a, 0xffc1a5];
const YELLOW = [0xa9781a, 0xdca928, 0xf9d343, 0xffea8c, 0xfffadb];
const CREAM = [0xb7a68c, 0xdccdb1, 0xf3e8d2, 0xfffaf0, 0xffffff];
const LEAF = [0x1f4a31, 0x2e6340, 0x438050, 0x61a062, 0x8dc07d, 0xb9dca0];
const LAMP = [0xc17a24, 0xf5b444, 0xffdc83, 0xfffbe0];
const POND = [0x3b8ea6, 0x50a8ba, 0x6fc2cc, 0xa3e0e0, 0xf1fffa];
const BOOKS = [
  RED.slice(0, 3),
  YELLOW.slice(0, 3),
  PAPER.slice(0, 3),
  [0x34437e, 0x4a5da5, 0x7388cc],
];

function drawFireplace(frame) {
  const canvas = createCanvas(56, 62);
  paintBlock(canvas, { x: 4, y: 8, width: 47, top: 5, front: 43 }, BRICK);
  eachPixel({ x: 5, y: 15, width: 45, height: 40 }, (x, y, column, row) => {
    const shift = Math.floor(row / 5) % 2 ? 4 : 0;
    if (row % 5 === 4 || (column + shift) % 9 === 8) canvas.set(x, y, BRICK[0]);
  });
  fillRect(canvas, { x: 2, y: 11, width: 51, height: 4 }, WOOD[3]);
  fillRect(canvas, { x: 2, y: 11, width: 51, height: 1 }, WOOD[4]);
  eachPixel({ x: 14, y: 27, width: 27, height: 28 }, (x, y, column, row) => {
    if (row < 9 && Math.hypot(column - 13, row - 13) > 14) return;
    canvas.set(x, y, row > 22 ? BRICK[0] : INK);
  });
  [10, 26, 40].forEach((x, index) => {
    fillRect(canvas, { x, y: 4, width: 6, height: 7 }, [YELLOW, CREAM, RED][index][2]);
    fillRect(canvas, { x: x + 1, y: 5, width: 4, height: 4 }, [RED, PAPER, CREAM][index][2]);
  });
  finish(canvas, INK, { height: 4 });
  line(canvas, { x: 19, y: 52 }, { x: 35, y: 49 }, WOOD[3]);
  line(canvas, { x: 19, y: 49 }, { x: 35, y: 52 }, WOOD[2]);
  paintFlame(canvas, { x: 27, y: 51, width: 17, height: 17 }, { frame });
  paintGlow(canvas, { x: 27, y: 44, radius: 26 }, { color: LAMP[1], frame, alpha: 26 });
  return canvas;
}

function drawBed() {
  const canvas = createCanvas(38, 56);
  paintBlock(canvas, { x: 2, y: 4, width: 33, top: 3, front: 8 }, WOOD);
  eachPixel({ x: 3, y: 13, width: 31, height: 31 }, (x, y, column, row) => {
    const isPillow = row < 9 && column > 4 && column < 26;
    const isFold = row === 11 || row === 12;
    const patch = (Math.floor(column / 8) + Math.floor(row / 8)) % 2;
    const quilt = toneAt(patch ? YELLOW : RED, 0.55 - (column / 31) * 0.2);
    const sheet = row < 11 ? toneAt(CREAM, 0.75 - (column / 31) * 0.2) : quilt;
    canvas.set(x, y, isPillow ? CREAM[row === 8 ? 1 : 3] : isFold ? CREAM[4] : sheet);
  });
  paintBlock(canvas, { x: 2, y: 43, width: 33, top: 2, front: 6 }, WOOD);
  return finish(canvas, INK, { height: 3 });
}

function drawTable() {
  const canvas = createCanvas(38, 40);
  paintBlock(canvas, { x: 2, y: 14, width: 33, top: 13, front: 3 }, WOOD);
  [4, 30].forEach((x) => fillRect(canvas, { x, y: 30, width: 3, height: 6 }, WOOD[1]));
  fillEllipse(canvas, { x: 12, y: 20, radiusX: 6, radiusY: 4 }, (x, y, nx, ny) =>
    canvas.set(x, y, Math.hypot(nx, ny) > 0.7 ? CREAM[4] : YELLOW[2]),
  );
  paintColumn(canvas, { x: 24, y: 9, width: 6, height: 11 }, { ramp: RED, flutes: 0 });
  fillRect(canvas, { x: 25, y: 5, width: 4, height: 4 }, CREAM[3]);
  fillRect(canvas, { x: 25, y: 13, width: 4, height: 4 }, CREAM[4]);
  return finish(canvas, INK, { height: 3 });
}

function drawArmchair() {
  const canvas = createCanvas(30, 38);
  paintBlock(canvas, { x: 4, y: 5, width: 20, top: 4, front: 14 }, PAPER);
  paintBlock(canvas, { x: 6, y: 19, width: 16, top: 7, front: 6 }, PAPER);
  [2, 21].forEach((x) => paintBlock(canvas, { x, y: 15, width: 5, top: 5, front: 12 }, PAPER));
  fillRect(canvas, { x: 10, y: 15, width: 8, height: 7 }, YELLOW[2]);
  fillRect(canvas, { x: 10, y: 15, width: 8, height: 1 }, YELLOW[4]);
  return finish(canvas, INK, { height: 3 });
}

function drawPlant(frame) {
  const canvas = createCanvas(28, 40);
  paintColumn(canvas, { x: 8, y: 24, width: 11, height: 11 }, { ramp: BRICK, flutes: 0 });
  fillRect(canvas, { x: 7, y: 23, width: 13, height: 3 }, BRICK[4]);
  const sway = [0, 0.6, 0, -0.6][frame];
  paintFoliage(
    canvas,
    [
      { x: 7 + sway, y: 17, radius: 6 },
      { x: 20 + sway, y: 17, radius: 6 },
      { x: 13 + sway, y: 11, radius: 8, front: 0.2, lift: 0.06 },
    ],
    { ramp: LEAF, seed: 3101 },
  );
  return finish(canvas, INK, { height: 3 });
}

const BALL = 112;

function ballMotif(dx, dy) {
  const reach = Math.hypot(dx, dy);
  if (reach > 38) return undefined;
  if (reach > 35 || (Math.abs(dy) < 3 && reach > 12) || (reach > 9 && reach < 12)) return INK;
  if (reach < 9) return CREAM[4];
  return dy < 0 ? RED[2] : CREAM[3];
}

const PORTRAITS = [
  ['.y...y.', 'yyyyyyy', 'ykyyyky', 'yryyyry', '.yyyyy.'],
  ['..ggg..', '.ggggg.', 'gkgggkg', '.ggggg.', '..g.g..'],
  ['..ooo..', '.ooooo.', '.kooko.', '.owwwo.', '..www..'],
];

function drawPhotos() {
  const canvas = createCanvas(48, 20);
  PORTRAITS.forEach((rows, index) => {
    const x = 1 + index * 16;
    fillRect(canvas, { x, y: 1 + (index % 2) * 2, width: 13, height: 13 }, WOOD[4]);
    fillRect(
      canvas,
      { x: x + 1, y: 2 + (index % 2) * 2, width: 11, height: 11 },
      [PAPER[4], CREAM[2], PAPER[3]][index],
    );
    drawRows(canvas, { x: x + 3, y: 5 + (index % 2) * 2 }, rows, {
      y: YELLOW[2],
      k: INK,
      r: RED[2],
      g: LEAF[3],
      o: 0xf08a3c,
      w: CREAM[3],
    });
  });
  return outline(canvas, INK);
}

function drawWindow(frame) {
  const canvas = createCanvas(32, 26);
  fillRect(canvas, { x: 3, y: 2, width: 26, height: 20 }, WOOD[4]);
  eachPixel({ x: 5, y: 4, width: 22, height: 16 }, (x, y, column, row) => {
    const isBar = column === 10 || column === 11 || row === 8;
    const cloud = Math.sin((column + frame * 3) * 0.5) + row * 0.2 < 0.2 && row > 1;
    canvas.set(x, y, isBar ? WOOD[4] : cloud ? 0xffffff : 0x8fd2f4);
  });
  [3, 24].forEach((x, side) =>
    eachPixel({ x, y: 3, width: 5, height: 16 }, (px, py, column) =>
      canvas.set(px, py, RED[(column + side) % 3 === 0 ? 1 : 3]),
    ),
  );
  return outline(canvas, INK);
}

function drawToys() {
  const canvas = createCanvas(32, 16);
  [
    { x: 6, ramp: RED },
    { x: 17, ramp: PAPER },
    { x: 26, ramp: YELLOW },
  ].forEach(({ x, ramp }) => {
    fillEllipse(canvas, { x, y: 8, radiusX: 4 }, (px, py, nx, ny) =>
      canvas.set(
        px,
        py,
        Math.abs(ny) < 0.15 ? INK : ny < 0 ? toneAt(ramp, 0.6 - nx * 0.3) : CREAM[nx > 0.4 ? 1 : 3],
      ),
    );
    canvas.set(x, 8, CREAM[4]);
  });
  return outline(canvas, INK);
}

export function drawHearth() {
  return composeBiome({
    id: 'hearth',
    edges: 'straight',
    floor: drawSlabs({
      ramp: PLANK,
      joint: SEAM,
      seed: 3111,
      width: 32,
      height: 8,
      shift: 12,
      wear: 0.22,
    }),
    path: drawSlabs({ ramp: TILE, joint: TILE[0], seed: 3112, wear: 0.24 }),
    wall: drawWallTile(CAP),
    passage: [INK, CAP[0], CAP[1], SEAM],
    gate: { ramp: WOOD, band: [RED[1], RED[2], YELLOW[2]], ink: INK },
    breakable: drawCrate({ ramp: WOOD, ink: INK, metal: YELLOW[2] }),
    frame: drawMasonryFrame({
      ramp: PAPER,
      cap: CAP,
      joint: PAPER[1],
      ink: INK,
      trim: CAP[4],
      post: WOOD,
      seed: 3113,
      brick: { width: 16, height: 15 },
      decorate: (canvas) =>
        eachPixel({ x: 0, y: 16, width: canvas.width, height: 14 }, (x, y, column, row) => {
          if (row > 9) canvas.set(x, y, column % 8 === 0 ? WOOD[1] : WOOD[row === 10 ? 4 : 3]);
          else if (hash(column >> 3, row >> 3, 3114) > 0.4 && column % 8 === 4 && row % 5 === 2)
            canvas.set(x, y, CREAM[3]);
        }),
    }),
    hazard: {
      frameMs: 240,
      bank: 5,
      frames: framesOf(LIQUID_FRAMES, (frame) => drawWaves(frame, { ramp: POND, seed: 3115 })),
    },
    props: {
      fireplace: tall(3, 1, framesOf(FLAME_FRAMES, drawFireplace), { frameMs: 130 }),
      bed: tall(2, 3, drawBed()),
      table: tall(2, 1, drawTable()),
      armchair: tall(1, 1, drawArmchair()),
      shelf: tall(2, 1, drawShelf({ wood: WOOD, ink: INK, books: BOOKS, seed: 8 })),
      plant: tall(1, 1, framesOf(4, drawPlant), { frameMs: 460 }),
      lamp: tall(
        1,
        1,
        framesOf(4, (frame) => drawPost({ ramp: WOOD, ink: INK, light: LAMP, frame })),
        { frameMs: 280 },
      ),
      ballRug: flat(
        7,
        7,
        drawRug({
          width: BALL,
          height: BALL,
          field: PAPER,
          trim: [CREAM[0], CREAM[3]],
          ink: INK,
          motif: ballMotif,
        }),
      ),
      toys: flat(2, 1, drawToys()),
      photos: onWall(3, 1, drawPhotos(), { drop: 0 }),
      window: onWall(2, 1, framesOf(4, drawWindow), { frameMs: 620, drop: 4 }),
    },
  });
}
