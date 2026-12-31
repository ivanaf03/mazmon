import {
  createCanvas,
  fillEllipse,
  fillRect,
  line,
  outline,
} from '../../capsuleArt/pixelCanvas.js';
import { eachPixel, hash, softNoise, toneAt } from '../brush.js';
import { composeBiome, flat, framesOf, onWall, tall } from '../kit/biome.js';
import { drawBanner, drawPost, drawShelf, drawWallTile, finish, paintBlock } from '../kit/decor.js';
import { paintGlow } from '../kit/fire.js';
import { drawMasonryFrame } from '../kit/frames.js';
import { drawSlabs } from '../kit/ground.js';
import { LIQUID_FRAMES, drawChasm } from '../kit/liquid.js';
import { drawCrate, drawPillar, paintColumn, paintOrb } from '../kit/stone.js';

const INK = 0x0f1024;
const TILE = [0x27355f, 0x304172, 0x3b4e86, 0x495f9a, 0x6d85ba];
const GROUT = 0x1b2548;
const MOSAIC = [0x1a2350, 0x212c62, 0x2a3875, 0x354589, 0x4a5da5];
const STONE = [0x3a4470, 0x4e5a8a, 0x6874a5, 0x8a96c0, 0xbac4e0];
const CAP = [0x151b3d, 0x1d264f, 0x283465, 0x37467d, 0x5367a0];
const BRASS = [0x6d4a1e, 0xa3742b, 0xd4a344, 0xf3cf74, 0xfff1c0];
const STAR = [0x5b7bd8, 0x8fb4ff, 0xd3e6ff, 0xffffff];
const WOOD = [0x2b1d2e, 0x412d3f, 0x5b4050, 0x7a5964, 0xa07d80];
const LAMP = [0x3f62c9, 0x6b9bf5, 0xa9d0ff, 0xf0f9ff];
const VOID = [0x05061a, 0x0a0d2a, 0x11173e, 0x1b2454];
const BOOKS = [
  [0x5a2140, 0x863057, 0xb8527c],
  [0x1f5a63, 0x2f8186, 0x59b5ae],
  [0x7a5520, 0xb0842f, 0xe0b656],
  [0x33408c, 0x4a5cb8, 0x7f92e0],
];
const PARCHMENT = [0x9a8558, 0xc9b27e, 0xe9d8a8];

function drawTelescope(frame) {
  const canvas = createCanvas(56, 72);
  [
    [28, 44, 14, 66],
    [28, 44, 42, 66],
    [28, 44, 28, 68],
  ].forEach(([x, y, toX, toY]) =>
    [0, 1, 2].forEach((thick) =>
      line(canvas, { x: x + thick, y }, { x: toX + thick, y: toY }, WOOD[4 - thick]),
    ),
  );
  for (let step = 0; step < 46; step += 0.5) {
    const share = step / 46;
    const half = 3 + share * 5;
    const x = 10 + step * 0.78;
    const y = 50 - step * 0.8;
    const isBand = step % 15 < 2 || step > 42;
    for (let side = -half; side <= half; side += 0.5) {
      const tone = toneAt(isBand ? BRASS : MOSAIC, 0.62 - (side / half) * 0.35);
      canvas.set(
        x + side * 0.7,
        y + side * 0.7,
        isBand ? tone : toneAt(BRASS, 0.5 - (side / half) * 0.4),
      );
      canvas.set(x + side * 0.7 + 1, y + side * 0.7, tone);
    }
  }
  fillEllipse(canvas, { x: 46, y: 13, radiusX: 5 }, (x, y, nx, ny) =>
    canvas.set(x, y, STAR[nx + ny < -0.4 ? 3 : frame === 1 ? 2 : 1]),
  );
  fillEllipse(canvas, { x: 28, y: 44, radiusX: 4 }, (x, y, nx, ny) =>
    canvas.set(x, y, toneAt(BRASS, 0.6 - (nx + ny) * 0.3)),
  );
  return finish(canvas, INK, { reach: 0.36, height: 4 });
}

function drawArmillary(frame) {
  const canvas = createCanvas(40, 56);
  paintBlock(canvas, { x: 10, y: 44, width: 19, top: 3, front: 5 }, STONE);
  paintColumn(canvas, { x: 17, y: 34, width: 5, height: 11 }, { ramp: BRASS, flutes: 0 });
  const center = { x: 19, y: 19 };
  const ring = (radiusX, radiusY, tone) => {
    for (let step = 0; step < 90; step += 1) {
      const angle = (step / 90) * Math.PI * 2;
      const x = center.x + Math.cos(angle) * radiusX;
      const y = center.y + Math.sin(angle) * radiusY;
      canvas.set(x, y, BRASS[tone]);
      canvas.set(x + 1, y, BRASS[tone - 1]);
    }
  };
  paintOrb(canvas, { ...center, radius: 5 }, [MOSAIC[2], STAR[0], STAR[1], STAR[2]]);
  const turn = (frame / 6) * Math.PI;
  ring(15, 15, 3);
  ring(Math.abs(Math.cos(turn)) * 13 + 1, 14, 2);
  ring(14, Math.abs(Math.sin(turn)) * 11 + 2, 4);
  outline(canvas, INK);
  finish(canvas, INK, { reach: 0.36, height: 3 });
  paintGlow(canvas, { ...center, radius: 12 }, { color: STAR[0], frame, alpha: 40 });
  return canvas;
}

const CONSTELLATIONS = [
  [
    [-62, -30],
    [-44, -44],
    [-26, -34],
    [-30, -14],
    [-48, -10],
  ],
  [
    [22, -46],
    [40, -34],
    [58, -40],
    [66, -20],
  ],
  [
    [-56, 26],
    [-38, 40],
    [-20, 30],
    [-6, 46],
  ],
  [
    [24, 22],
    [42, 14],
    [60, 28],
    [48, 44],
    [28, 40],
    [24, 22],
  ],
];

function drawStarMap(frame) {
  const width = 176;
  const height = 112;
  const canvas = createCanvas(width, height);
  const middle = { x: width / 2 - 0.5, y: height / 2 - 0.5 };
  eachPixel({ width, height }, (x, y) => {
    const dx = (x - middle.x) / middle.x;
    const dy = (y - middle.y) / middle.y;
    const reach = Math.hypot(dx, dy);
    if (reach > 1) return;
    const cloud = softNoise(x, y, { cell: 16, period: 192, seed: 2501 });
    const isRing = [0.985, 0.93, 0.5].some((ring) => Math.abs(reach - ring) < 0.009);
    const angle = Math.atan2(dy, dx) / (Math.PI * 2) + 0.5;
    const isTick = reach > 0.93 && (angle * 48) % 1 < 0.12;
    const star = hash(x, y, 2502) > 0.992 && reach < 0.92;
    const tone = star ? STAR[Math.floor(hash(x, y, 3) * 3)] : toneAt(MOSAIC, cloud * 0.7);
    canvas.set(x, y, isRing || isTick ? BRASS[reach < 0.6 ? 1 : 2] : tone);
  });
  CONSTELLATIONS.forEach((stars, index) => {
    const spots = stars.map(([x, y]) => ({
      x: Math.round(middle.x + x),
      y: Math.round(middle.y + y),
    }));
    spots.slice(1).forEach((spot, step) => line(canvas, spots[step], spot, STAR[0]));
    spots.forEach(({ x, y }, step) => {
      const isBright = (step + index + frame) % 4 === 0;
      fillRect(canvas, { x: x - 1, y, width: 3, height: 1 }, STAR[isBright ? 3 : 1]);
      fillRect(canvas, { x, y: y - 1, width: 1, height: 3 }, STAR[isBright ? 3 : 1]);
      if (isBright)
        [-2, 2].forEach((reach) => [
          canvas.set(x + reach, y, STAR[2]),
          canvas.set(x, y + reach, STAR[2]),
        ]);
    });
  });
  return canvas;
}

function drawDesk() {
  const canvas = createCanvas(38, 40);
  paintBlock(canvas, { x: 2, y: 12, width: 33, top: 13, front: 9 }, WOOD);
  eachPixel({ x: 6, y: 13, width: 18, height: 10 }, (x, y, column, row) =>
    canvas.set(x, y, hash(column, row, 2503) > 0.86 ? MOSAIC[1] : PARCHMENT[row === 9 ? 0 : 2]),
  );
  line(canvas, { x: 9, y: 20 }, { x: 19, y: 15 }, BRASS[1]);
  paintColumn(canvas, { x: 28, y: 6, width: 4, height: 10 }, { ramp: BRASS, flutes: 0 });
  paintOrb(canvas, { x: 29, y: 5, radius: 3 }, LAMP);
  return finish(canvas, INK, { height: 3 });
}

function drawGlobe(frame) {
  const canvas = createCanvas(28, 40);
  fillRect(canvas, { x: 8, y: 32, width: 12, height: 3 }, WOOD[3]);
  paintColumn(canvas, { x: 12, y: 24, width: 4, height: 9 }, { ramp: BRASS, flutes: 0 });
  fillEllipse(canvas, { x: 13, y: 15, radiusX: 10 }, (x, y, nx, ny) => {
    const land = Math.sin((nx + frame * 0.5) * 4) + Math.cos(ny * 5 + nx * 2) > 0.8;
    canvas.set(x, y, toneAt(land ? BRASS : [MOSAIC[1], STAR[0], STAR[1]], 0.55 - (nx + ny) * 0.28));
  });
  return finish(canvas, INK, { height: 3 });
}

function drawWindow(frame) {
  const canvas = createCanvas(32, 30);
  fillEllipse(canvas, { x: 15, y: 14, radiusX: 14, radiusY: 13 }, (x, y, nx, ny) => {
    const reach = Math.hypot(nx, ny);
    const star = hash(x, y, 2504) > 0.93;
    if (reach > 0.86) return canvas.set(x, y, toneAt(BRASS, 0.55 - (nx + ny) * 0.3));
    canvas.set(x, y, star ? STAR[(x + frame) % 3 === 0 ? 3 : 1] : toneAt(VOID, 0.9 - reach * 0.4));
  });
  fillEllipse(canvas, { x: 19, y: 10, radiusX: 4 }, (x, y) => canvas.set(x, y, STAR[2]));
  fillEllipse(canvas, { x: 21, y: 9, radiusX: 3 }, (x, y) => canvas.set(x, y, VOID[2]));
  return outline(canvas, INK);
}

function drawXatuTotem() {
  const canvas = createCanvas(28, 60);
  const green = [0x1f5f46, 0x2f8a5c, 0x55b979, 0x9fe0a4];
  paintColumn(canvas, { x: 6, y: 12, width: 15, height: 43 }, { ramp: STONE, flutes: 0 });
  [12, 34].forEach((y) => {
    fillRect(canvas, { x: 6, y, width: 15, height: 7 }, green[1]);
    fillRect(canvas, { x: 6, y, width: 15, height: 1 }, green[3]);
    [9, 16].forEach((x) =>
      fillEllipse(canvas, { x, y: y + 9, radiusX: 2 }, (px, py) => canvas.set(px, py, STAR[3])),
    );
    [9, 16].forEach((x) => canvas.set(x, y + 9, 0xb02e3f));
    fillRect(canvas, { x: 11, y: y + 10, width: 4, height: 4 }, BRASS[3]);
    fillRect(canvas, { x: 6, y: y + 17, width: 15, height: 2 }, 0xb02e3f);
  });
  [-1, 1].forEach((side) => line(canvas, { x: 13, y: 12 }, { x: 13 + side * 6, y: 3 }, green[2]));
  return finish(canvas, INK, { height: 3 });
}

export function drawObservatory() {
  return composeBiome({
    id: 'observatory',
    edges: 'straight',
    floor: drawSlabs({ ramp: TILE, joint: GROUT, seed: 2511, wear: 0.2 }),
    path: drawSlabs({
      ramp: MOSAIC,
      joint: BRASS[0],
      seed: 2512,
      width: 32,
      height: 32,
      wear: 0.2,
    }),
    wall: drawWallTile(CAP),
    passage: [INK, CAP[0], CAP[1], MOSAIC[0]],
    gate: { ramp: BRASS, band: [STAR[0], STAR[1], STAR[2]], ink: INK },
    breakable: drawCrate({ ramp: WOOD, ink: INK, metal: BRASS[3] }),
    frame: drawMasonryFrame({
      ramp: STONE,
      cap: CAP,
      joint: STONE[0],
      ink: INK,
      trim: BRASS[2],
      post: BRASS,
      seed: 2513,
      brick: { width: 20, height: 7 },
    }),
    hazard: {
      frameMs: 260,
      bank: 8,
      frames: framesOf(LIQUID_FRAMES, (frame) =>
        drawChasm(frame, { ramp: VOID, mist: 0x2d3b86, glow: [STAR[1], STAR[3]], seed: 2514 }),
      ),
    },
    props: {
      telescope: tall(3, 2, framesOf(2, drawTelescope), { frameMs: 900 }),
      armillary: tall(2, 2, framesOf(6, drawArmillary), { frameMs: 260 }),
      totem: tall(1, 1, drawXatuTotem()),
      desk: tall(2, 1, drawDesk()),
      globe: tall(1, 1, framesOf(4, drawGlobe), { frameMs: 420 }),
      shelf: tall(2, 1, drawShelf({ wood: WOOD, ink: INK, books: BOOKS, seed: 5 })),
      pillar: tall(1, 1, drawPillar({ ramp: STONE, ink: INK, seed: 3 })),
      lamp: tall(
        1,
        1,
        framesOf(4, (frame) => drawPost({ ramp: BRASS, ink: INK, light: LAMP, frame })),
        { frameMs: 280 },
      ),
      starMap: flat(11, 7, framesOf(4, drawStarMap), { frameMs: 460 }),
      window: onWall(2, 1, framesOf(3, drawWindow), { frameMs: 520, drop: 6 }),
      banner: onWall(1, 1, drawBanner({ cloth: MOSAIC, trim: BRASS[2], ink: INK, rod: BRASS[3] }), {
        drop: 10,
      }),
    },
  });
}
