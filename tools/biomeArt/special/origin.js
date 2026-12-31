import { createCanvas, fillEllipse, fillRect, outline } from '../../capsuleArt/pixelCanvas.js';
import { eachPixel, hash, softNoise, toneAt } from '../brush.js';
import { composeBiome, flat, framesOf, onWall, tall } from '../kit/biome.js';
import { drawBanner, drawWallTile } from '../kit/decor.js';
import { paintGlow } from '../kit/fire.js';
import { drawMasonryFrame } from '../kit/frames.js';
import { drawSlabs } from '../kit/ground.js';
import { LIQUID_FRAMES, drawChasm } from '../kit/liquid.js';
import { drawPillar, drawUrn } from '../kit/stone.js';

const INK = 0x2a2440;
const MARBLE = [0x8d8bb0, 0xa09ec1, 0xb3b2d0, 0xc6c5de, 0xe3e3f1];
const VEIN = 0x7f7da6;
const GOLD = [0x94681f, 0xc9952f, 0xf0c451, 0xfde493, 0xfffbe2];
const BRICK = [0x8f8db4, 0xa9a8c9, 0xc4c3dc, 0xdcdceb, 0xf8f8ff];
const CAP = [0x9a98bd, 0xb3b2d0, 0xcbcae1, 0xe1e1ef, 0xffffff];
const JADE = [0x1c7a5a, 0x3cc48a, 0xb0f7cf];
const VOID = [0x120d33, 0x1d164c, 0x2b2168, 0x3d2f87];
const PLATES = [
  0xb5b09a, 0x62b957, 0x4a90dd, 0xf08a3c, 0xf2ce3b, 0x74cfc0, 0xd87a45, 0xc6b78b, 0xaa67c8,
  0x91bf2c, 0x8fa8dd, 0xce3f6b, 0x5269ad, 0xf97178, 0xec8fe6, 0x5a5366, 0x0b6dc3, 0x5a8ea2,
];

function lighter(color, share) {
  const channel = (shift) => {
    const value = (color >> shift) & 0xff;
    return Math.round(value + (255 - value) * share) << shift;
  };
  return channel(16) | channel(8) | channel(0);
}

const WHEEL = { width: 240, height: 176 };
const WHEEL_FRAMES = 6;

function plateTone(dx, dy, frame) {
  const count = PLATES.length;
  for (let index = 0; index < count; index += 1) {
    const angle = (index / count) * Math.PI * 2 - Math.PI / 2;
    const px = dx - Math.cos(angle) * 97;
    const py = dy - Math.sin(angle) * 67;
    if (Math.abs(px) > 9 || Math.abs(py) > 6) continue;
    if (Math.abs(px) > 7 || Math.abs(py) > 4) return GOLD[1];
    const lit = (index + frame * 3) % count < 3 ? 0.55 : 0;
    return lighter(PLATES[index], (px + py < -3 ? 0.35 : 0) + lit);
  }
  return null;
}

function drawWheel(frame) {
  const canvas = createCanvas(WHEEL.width, WHEEL.height);
  const middle = { x: WHEEL.width / 2 - 0.5, y: WHEEL.height / 2 - 0.5 };
  eachPixel(WHEEL, (x, y) => {
    const dx = x - middle.x;
    const dy = y - middle.y;
    const reach = Math.hypot(dx / middle.x, dy / middle.y);
    if (reach > 1) return;
    const plate = plateTone(dx, dy, frame);
    if (plate !== null) return canvas.set(x, y, plate);
    const isLine = [0.985, 0.66, 0.63, 0.3].some((ring) => Math.abs(reach - ring) < 0.009);
    if (isLine) return canvas.set(x, y, GOLD[2]);
    const angle = Math.atan2(dy / middle.y, dx / middle.x);
    const ray = 0.36 + 0.24 * Math.abs(Math.cos(angle * 2)) ** 6;
    if (reach < 0.62 && Math.abs(reach - ray) < 0.014) return canvas.set(x, y, GOLD[1]);
    if (reach < 0.3) {
      const swirl = Math.sin(angle * 3 + reach * 26 - (frame / WHEEL_FRAMES) * Math.PI * 2);
      return canvas.set(x, y, swirl > 0.86 ? JADE[1] : toneAt(VOID, 0.3 + swirl * 0.3));
    }
    const veil = softNoise(x, y, { cell: 16, period: 240, seed: 3701 });
    canvas.set(x, y, toneAt(MARBLE, 0.35 + veil * 0.4));
  });
  return canvas;
}

function drawMote(frame) {
  const canvas = createCanvas(16, 22);
  const y = [12, 10, 8, 10][frame];
  fillEllipse(canvas, { x: 8, y, radiusX: 2 }, (x, py, nx) =>
    canvas.set(x, py, GOLD[nx < 0 ? 4 : 3]),
  );
  paintGlow(canvas, { x: 8, y, radius: 7 }, { color: GOLD[2], frame, alpha: 44 });
  return canvas;
}

function drawRelief(frame) {
  const canvas = createCanvas(48, 30);
  fillEllipse(canvas, { x: 23, y: 14, radiusX: 13 }, (x, y, nx, ny) => {
    const reach = Math.hypot(nx, ny);
    const angle = Math.atan2(ny, nx);
    const isRing = reach > 0.62 && reach < 0.84;
    const isSpike = reach >= 0.84 && Math.abs(Math.cos(angle * 2)) > 0.9;
    if (isRing || isSpike) canvas.set(x, y, toneAt(GOLD, 0.7 - (nx + ny) * 0.25));
    else if (reach < 0.4) canvas.set(x, y, JADE[[0, 1, 2, 1][frame]]);
  });
  [-1, 1].forEach((side) =>
    eachPixel({ x: 23 + side * 18 - 3, y: 12, width: 7, height: 4 }, (x, y, column) =>
      canvas.set(x, y, GOLD[column % 3 === 0 ? 3 : 2]),
    ),
  );
  return outline(canvas, INK);
}

function drawStarFloor() {
  const canvas = drawSlabs({
    ramp: MARBLE,
    joint: VEIN,
    seed: 3711,
    width: 32,
    height: 32,
    wear: 0.2,
  });
  [0, 32].forEach((x) =>
    [0, 32].forEach((y) => {
      fillRect(canvas, { x: x + 30, y: y + 31, width: 3, height: 1 }, GOLD[2]);
      fillRect(canvas, { x: x + 31, y: y + 30, width: 1, height: 3 }, GOLD[2]);
    }),
  );
  return canvas;
}

export function drawOrigin() {
  return composeBiome({
    id: 'origin',
    edges: 'straight',
    floor: drawStarFloor(),
    path: drawSlabs({
      ramp: GOLD.slice(1),
      joint: GOLD[1],
      seed: 3712,
      width: 64,
      height: 16,
      wear: 0.16,
    }),
    wall: drawWallTile(CAP),
    passage: [INK, VOID[1], VOID[2], GOLD[0]],
    gate: { ramp: GOLD, band: JADE, ink: INK },
    breakable: drawUrn({ ramp: MARBLE, ink: INK, band: JADE[1] }),
    frame: drawMasonryFrame({
      ramp: BRICK,
      cap: CAP,
      joint: BRICK[0],
      ink: INK,
      trim: GOLD[2],
      post: GOLD,
      seed: 3713,
      brick: { width: 28, height: 15 },
      decorate: (canvas) => {
        for (let x = 0; x < canvas.width; x += 1) {
          const wave = Math.round(Math.sin((x / 14) * Math.PI) * 2);
          canvas.set(x, 23 + wave, GOLD[2]);
          canvas.set(x, 24 + wave, GOLD[1]);
          if (hash(x, 1, 3714) > 0.97) canvas.set(x, 19, GOLD[4]);
        }
      },
    }),
    hazard: {
      frameMs: 240,
      bank: 9,
      frames: framesOf(LIQUID_FRAMES, (frame) =>
        drawChasm(frame, { ramp: VOID, mist: 0x5a49b8, glow: [GOLD[2], 0xffffff], seed: 3715 }),
      ),
    },
    props: {
      pillar: tall(1, 1, drawPillar({ ramp: MARBLE, ink: INK, seed: 3 })),
      sigil: flat(15, 11, framesOf(WHEEL_FRAMES, drawWheel), { frameMs: 220 }),
      mote: flat(1, 1, framesOf(4, drawMote), { frameMs: 260 }),
      relief: onWall(3, 1, framesOf(4, drawRelief), { frameMs: 420, drop: 6 }),
      banner: onWall(1, 1, drawBanner({ cloth: MARBLE, trim: GOLD[2], ink: INK, rod: GOLD[3] }), {
        drop: 10,
      }),
    },
  });
}
