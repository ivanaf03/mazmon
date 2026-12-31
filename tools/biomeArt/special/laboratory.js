import {
  createCanvas,
  fillEllipse,
  fillRect,
  line,
  outline,
} from '../../capsuleArt/pixelCanvas.js';
import { eachPixel, hash, toneAt } from '../brush.js';
import { composeBiome, flat, framesOf, onWall, tall } from '../kit/biome.js';
import { drawWallTile, finish, paintBlock } from '../kit/decor.js';
import { paintGlow } from '../kit/fire.js';
import { drawMasonryFrame } from '../kit/frames.js';
import { drawJoined } from '../kit/joined.js';
import { drawSlabs } from '../kit/ground.js';
import { LIQUID_FRAMES, drawWaves } from '../kit/liquid.js';
import { drawCrate, paintColumn } from '../kit/stone.js';

const INK = 0x10141f;
const PANEL = [0x56657a, 0x66768c, 0x788aa0, 0x8d9fb3, 0xb3c2d0];
const SEAM = 0x434f62;
const DECK = [0x2c3547, 0x364155, 0x424e64, 0x515f77, 0x70809a];
const STEEL = [0x272e3d, 0x424c60, 0x667288, 0x95a1b3, 0xd3dbe5];
const CAP = [0x1c2331, 0x283142, 0x364156, 0x48566e, 0x687891];
const FLUID = [0x3b1c78, 0x5a2fb0, 0x8450dc, 0xb68bfa, 0xefe0ff];
const ALERT = [0x7c1626, 0xc4263a, 0xff5660, 0xffc2b8];
const SCREEN = [0x0c3a3f, 0x15706e, 0x3bd0b4, 0xcffff0];
const AMBER = [0x9c6a14, 0xe6a52a, 0xffe07d];
const ACID = [0x2a1a63, 0x3d2690, 0x5938bd, 0x8f6cec, 0xe6d8ff];

function drawTank(frame) {
  const canvas = createCanvas(40, 72);
  paintBlock(canvas, { x: 4, y: 50, width: 31, top: 6, front: 10 }, STEEL);
  eachPixel({ x: 7, y: 11, width: 25, height: 44 }, (x, y, column, row) => {
    const across = column / 24;
    const swirl = Math.sin(row * 0.25 + column * 0.3 + (frame * Math.PI) / 2) * 0.08;
    canvas.set(x, y, toneAt(FLUID, 0.55 - Math.abs(across - 0.35) * 0.6 + swirl));
  });
  fillEllipse(canvas, { x: 19, y: 34, radiusX: 6, radiusY: 10 }, (x, y, nx, ny) => {
    if (Math.hypot(nx, ny) < 1) canvas.set(x, y, FLUID[0]);
  });
  fillEllipse(canvas, { x: 19, y: 23, radiusX: 4, radiusY: 5 }, (x, y) =>
    canvas.set(x, y, FLUID[0]),
  );
  [-1, 1].forEach((side) =>
    line(canvas, { x: 19 + side * 4, y: 30 }, { x: 19 + side * 9, y: 39 }, FLUID[0]),
  );
  [0, 1, 2, 3].forEach((bubble) => {
    const rise = (frame * 5 + bubble * 11) % 36;
    fillRect(canvas, { x: 11 + bubble * 5, y: 50 - rise, width: 2, height: 2 }, FLUID[4]);
  });
  fillRect(canvas, { x: 9, y: 13, width: 2, height: 36 }, FLUID[4], 190);
  paintBlock(canvas, { x: 5, y: 4, width: 29, top: 4, front: 6 }, STEEL);
  fillRect(canvas, { x: 17, y: 60, width: 5, height: 2 }, frame % 2 ? ALERT[2] : ALERT[0]);
  outline(canvas, INK);
  finish(canvas, INK, { height: 4 });
  return canvas;
}

function drawConsole(frame) {
  const canvas = createCanvas(54, 46);
  paintBlock(canvas, { x: 3, y: 24, width: 47, top: 7, front: 10 }, STEEL);
  [4, 20, 36].forEach((x, index) => {
    paintBlock(canvas, { x, y: 6, width: 14, top: 1, front: 15 }, CAP);
    eachPixel({ x: x + 2, y: 9, width: 10, height: 10 }, (px, py, column, row) => {
      const wave = 5 + Math.sin((column + frame * 2 + index * 3) * 0.9) * (2 + index);
      const isLit =
        index === 1 ? hash(column >> 1, row, frame + 3501) > 0.55 : Math.abs(row - wave) < 1;
      canvas.set(px, py, isLit ? SCREEN[2] : SCREEN[0]);
    });
  });
  for (let key = 0; key < 14; key += 1) {
    const lit = (key * 3 + frame) % 5 === 0;
    fillRect(
      canvas,
      { x: 6 + key * 3, y: 26 + (key % 2) * 2, width: 2, height: 1 },
      lit ? AMBER[2] : STEEL[1],
    );
  }
  return finish(canvas, INK, { height: 3 });
}

function drawServer(frame) {
  const canvas = createCanvas(24, 48);
  paintBlock(canvas, { x: 3, y: 5, width: 17, top: 4, front: 33 }, CAP);
  for (let unit = 0; unit < 6; unit += 1) {
    const y = 12 + unit * 5;
    fillRect(canvas, { x: 5, y, width: 13, height: 3 }, INK);
    [0, 1, 2, 3].forEach((light) => {
      const isOn = hash(unit * 4 + light, frame, 3502) > 0.45;
      canvas.set(
        7 + light * 3,
        y + 1,
        isOn ? [SCREEN[2], AMBER[1], SCREEN[2], ALERT[2]][light] : CAP[3],
      );
    });
  }
  return finish(canvas, INK, { height: 3 });
}

const RING = { width: 144, height: 112 };
const PULSE = [1, 2, 3, 2];

function drawContainment(frame) {
  const canvas = createCanvas(RING.width, RING.height);
  const middle = { x: RING.width / 2 - 0.5, y: RING.height / 2 - 0.5 };
  eachPixel(RING, (x, y) => {
    const dx = (x - middle.x) / middle.x;
    const dy = (y - middle.y) / middle.y;
    const reach = Math.hypot(dx, dy);
    if (reach > 1) return;
    const angle = (Math.atan2(dy, dx) / (Math.PI * 2) + 1) % 1;
    const isHatch = reach > 0.86 && Math.floor(angle * 40 + reach * 4) % 2 === 0;
    if (reach > 0.985) return canvas.set(x, y, INK);
    if (reach > 0.86) return canvas.set(x, y, isHatch ? AMBER[1] : INK);
    if (reach > 0.8) return canvas.set(x, y, FLUID[PULSE[frame]]);
    const isSpoke = reach > 0.4 && Math.abs(((angle * 8) % 1) - 0.5) < 0.03;
    const isCore = Math.abs(reach - 0.4) < 0.02;
    canvas.set(
      x,
      y,
      isSpoke || isCore
        ? FLUID[PULSE[(frame + 1) % 4]]
        : toneAt(DECK, 0.3 + (hash(x >> 2, y >> 2, 3503) - 0.5) * 0.2),
    );
  });
  return canvas;
}

function drawCables() {
  const canvas = createCanvas(48, 16);
  [
    [2, ALERT[1]],
    [5, SCREEN[1]],
    [8, AMBER[1]],
  ].forEach(([base, color], index) => {
    for (let x = 0; x < 48; x += 1) {
      const y = base + Math.sin(x / 7 + index * 1.4) * 3 + 2;
      canvas.set(x, y, color);
      canvas.set(x, y + 1, INK);
    }
  });
  return canvas;
}

function drawBrokenTank() {
  const canvas = createCanvas(40, 48);
  paintBlock(canvas, { x: 4, y: 26, width: 31, top: 6, front: 10 }, STEEL);
  for (let x = 7; x < 32; x += 1) {
    const height = 4 + Math.floor(hash(x >> 2, 1, 3504) * 14);
    fillRect(
      canvas,
      { x, y: 29 - height, width: 1, height },
      x % 4 === 0 ? FLUID[4] : FLUID[3],
      170,
    );
  }
  fillEllipse(canvas, { x: 19, y: 29, radiusX: 12, radiusY: 2 }, (x, y) =>
    canvas.set(x, y, FLUID[1]),
  );
  outline(canvas, INK);
  return finish(canvas, INK, { height: 4 });
}

function drawSpill(frame) {
  const canvas = createCanvas(48, 32);
  eachPixel({ width: 48, height: 32 }, (x, y) => {
    const dx = (x - 23.5) / 23;
    const dy = (y - 15.5) / 15;
    const angle = Math.atan2(dy, dx);
    const reach = Math.hypot(dx, dy) / (0.84 + Math.sin(angle * 4) * 0.12);
    if (reach > 1) return;
    const shine = Math.sin(x * 0.3 - y * 0.7 + (frame * Math.PI) / 2) > 0.88;
    canvas.set(x, y, reach > 0.9 ? FLUID[0] : shine ? FLUID[4] : FLUID[reach > 0.55 ? 1 : 2]);
  });
  paintGlow(canvas, { x: 24, y: 16, radius: 15 }, { color: FLUID[2], frame, alpha: 20 });
  return canvas;
}

function drawAlarm(frame) {
  const canvas = createCanvas(24, 22);
  fillRect(canvas, { x: 8, y: 10, width: 8, height: 3 }, STEEL[2]);
  fillEllipse(canvas, { x: 11, y: 8, radiusX: 3 }, (x, y, nx) =>
    canvas.set(x, y, frame % 2 ? ALERT[nx < 0 ? 3 : 2] : ALERT[nx < 0 ? 1 : 0]),
  );
  outline(canvas, INK);
  if (frame % 2)
    paintGlow(canvas, { x: 11, y: 8, radius: 10 }, { color: ALERT[2], frame, alpha: 60 });
  return canvas;
}

function drawWallScreen(frame) {
  const canvas = createCanvas(48, 26);
  fillRect(canvas, { x: 1, y: 1, width: 46, height: 22 }, STEEL[1]);
  eachPixel({ x: 3, y: 3, width: 42, height: 18 }, (x, y, column, row) => {
    const pulse = column % 21 < 4 ? [0, -6, 6, -2][column % 21] : 0;
    const isLine = Math.abs(row - 9 - pulse) < 1;
    const isScan = column === (frame * 11) % 42;
    canvas.set(
      x,
      y,
      isScan
        ? SCREEN[3]
        : isLine
          ? SCREEN[2]
          : row % 6 === 0 || column % 7 === 0
            ? SCREEN[1]
            : SCREEN[0],
    );
  });
  return outline(canvas, INK);
}

const RAIL = {
  rise: 12,
  inset: 5,
  ink: INK,
  lit: STEEL[4],
  lip: STEEL[2],
  top: () => STEEL[3],
  face: (x, row) => (row < 3 ? AMBER[(x >> 1) % 2 ? 1 : 0] : x % 5 === 1 ? STEEL[3] : INK),
};

export function drawLaboratory() {
  return composeBiome({
    id: 'laboratory',
    edges: 'straight',
    floor: drawSlabs({ ramp: PANEL, joint: SEAM, seed: 3511, wear: 0.16 }),
    path: drawSlabs({ ramp: DECK, joint: INK, seed: 3512, width: 32, height: 16, wear: 0.2 }),
    wall: drawWallTile(CAP),
    passage: [INK, CAP[0], CAP[1], DECK[0]],
    gate: { ramp: STEEL, band: [ALERT[0], ALERT[1], ALERT[2]], ink: INK },
    breakable: drawCrate({ ramp: STEEL, ink: INK, metal: AMBER[1] }),
    frame: drawMasonryFrame({
      ramp: PANEL,
      cap: CAP,
      joint: SEAM,
      ink: INK,
      trim: CAP[4],
      post: STEEL,
      seed: 3513,
      brick: { width: 32, height: 15 },
      decorate: (canvas) => {
        for (let x = 0; x < canvas.width; x += 1)
          fillRect(canvas, { x, y: 25, width: 1, height: 3 }, (x >> 2) % 2 ? AMBER[1] : INK);
      },
    }),
    hazard: {
      frameMs: 240,
      bank: 5,
      frames: framesOf(LIQUID_FRAMES, (frame) => drawWaves(frame, { ramp: ACID, seed: 3514 })),
    },
    props: {
      tank: tall(2, 2, framesOf(4, drawTank), { frameMs: 260 }),
      brokenTank: tall(2, 1, drawBrokenTank()),
      console: tall(3, 1, framesOf(4, drawConsole), { frameMs: 220 }),
      server: tall(1, 1, framesOf(4, drawServer), { frameMs: 240 }),
      column: tall(1, 1, drawColumn()),
      rail: tall(1, 1, drawJoined(RAIL), { joins: [] }),
      containment: flat(9, 7, framesOf(4, drawContainment), { frameMs: 260 }),
      cables: flat(3, 1, drawCables()),
      spill: flat(3, 2, framesOf(4, drawSpill), { frameMs: 280 }),
      alarm: onWall(1, 1, framesOf(2, drawAlarm), { frameMs: 520, drop: 4 }),
      wallScreen: onWall(3, 1, framesOf(4, drawWallScreen), { frameMs: 240, drop: 4 }),
    },
  });
}

function drawColumn() {
  const canvas = createCanvas(24, 48);
  paintColumn(canvas, { x: 5, y: 5, width: 13, height: 36 }, { ramp: STEEL, flutes: 4 });
  [9, 34].forEach((y) =>
    eachPixel({ x: 4, y, width: 15, height: 4 }, (x, py, column, row) =>
      canvas.set(x, py, ((column + row) >> 1) % 2 ? AMBER[1] : INK),
    ),
  );
  return finish(canvas, INK, { height: 3 });
}
