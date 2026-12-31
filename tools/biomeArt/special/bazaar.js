import {
  createCanvas,
  fillEllipse,
  fillRect,
  line,
  outline,
} from '../../capsuleArt/pixelCanvas.js';
import { eachPixel, hash, toneAt } from '../brush.js';
import { composeBiome, flat, framesOf, onWall, tall } from '../kit/biome.js';
import { drawBanner, drawRug, drawWallTile, finish, paintBlock } from '../kit/decor.js';
import { paintGlow } from '../kit/fire.js';
import { drawMasonryFrame } from '../kit/frames.js';
import { drawFlagstones, drawSlabs } from '../kit/ground.js';
import { LIQUID_FRAMES, drawWaves } from '../kit/liquid.js';
import { drawCrate, drawUrn, paintColumn, paintOrb } from '../kit/stone.js';

const INK = 0x1d1712;
const TILE = [0x9b6b3c, 0xb07e49, 0xc49259, 0xd6a86d, 0xe9c48b];
const GROUT = 0x7d5330;
const GREEN = [0x23522f, 0x2f6f3a, 0x3f8d47, 0x5cab57, 0x92cf78];
const RED = [0x74201e, 0xa03026, 0xc94a30, 0xe67548, 0xf8ac79];
const PLASTER = [0xa77d4d, 0xc49a65, 0xdcb882, 0xefd4a4, 0xfceccb];
const CAP = [0x5e3a26, 0x784d31, 0x93633f, 0xb07e52, 0xcfa071];
const WOOD = [0x3b2318, 0x573624, 0x754c32, 0x966744, 0xb98a60];
const GOLD = [0x8a5616, 0xbd8024, 0xe8b03c, 0xfbd96e, 0xfff3bd];
const PURPLE = [0x3b2152, 0x553173, 0x744795, 0x9767b6, 0xc09bd8];
const TEAL = [0x134f55, 0x1c6f73, 0x2f9391, 0x5bbab1, 0xa3e2d5];
const CREAM = 0xfcf1d6;
const LAMPS = [RED, TEAL, GOLD, PURPLE];

function zigzag(dx, dy) {
  const wave = Math.abs((((dx % 16) + 16) % 16) - 8);
  const level = dy + wave;
  return Math.abs(level - 4) < 2 ? RED[2] : Math.abs(level - 4) < 3 ? GOLD[3] : undefined;
}

function paintAwning(canvas, { x, y, width, height }, cloth) {
  eachPixel({ x, y, width, height }, (px, py, column, row) => {
    const stripe = Math.floor(column / 6) % 2;
    const isFringe = row > height - 5;
    if (isFringe && Math.abs((column % 6) - 2.5) > height - row) return;
    const level = 0.75 - (row / height) * 0.4;
    canvas.set(px, py, stripe ? toneAt(cloth, level) : toneAt(PLASTER, level + 0.2));
  });
}

function drawStall(cloth, paintGoods) {
  const canvas = createCanvas(52, 58);
  [4, 44].forEach((x) =>
    paintColumn(canvas, { x, y: 14, width: 4, height: 38 }, { ramp: WOOD, flutes: 0 }),
  );
  fillRect(canvas, { x: 8, y: 20, width: 36, height: 16 }, WOOD[0]);
  paintBlock(canvas, { x: 2, y: 32, width: 48, top: 9, front: 11 }, WOOD);
  eachPixel({ x: 2, y: 42, width: 48, height: 7 }, (x, y, column, row) => {
    if (Math.abs((column % 12) - 6) < 6 - row) canvas.set(x, y, toneAt(cloth, 0.6 - row * 0.06));
  });
  paintGoods(canvas);
  paintAwning(canvas, { x: 1, y: 4, width: 50, height: 18 }, cloth);
  return finish(canvas, INK, { height: 4 });
}

function fruitGoods(canvas) {
  [6, 13, 20, 27, 34, 41].forEach((x, index) => {
    const ramp = [RED, GOLD, GREEN, PURPLE, RED, GOLD][index];
    paintOrb(canvas, { x: x + 2, y: 36, radius: 3 }, ramp);
    paintOrb(canvas, { x: x + 4, y: 31, radius: 3 }, ramp);
  });
}

function potionGoods(canvas) {
  [6, 14, 22, 30, 38].forEach((x, index) => {
    const ramp = [TEAL, PURPLE, RED, GREEN, GOLD][index];
    fillRect(canvas, { x: x + 2, y: 25, width: 3, height: 5 }, CREAM);
    paintOrb(canvas, { x: x + 3, y: 33, radius: 4 }, ramp);
    fillRect(canvas, { x: x + 2, y: 24, width: 3, height: 2 }, WOOD[3]);
  });
}

function drawJar(ramp) {
  const canvas = createCanvas(24, 36);
  const halves = [4, 5, 4, 3, 4, 6, 8, 9, 9, 9, 9, 9, 8, 8, 7, 7, 6, 6, 5, 5, 5];
  halves.forEach((half, row) =>
    eachPixel({ x: 11 - half, y: 8 + row, width: half * 2 + 1, height: 1 }, (x, y, column) => {
      const wave = row > 7 && row < 13 && (column + row) % 4 < 2;
      canvas.set(x, y, wave ? GOLD[3] : toneAt(ramp, 0.85 - (column / (half * 2)) * 0.75));
    }),
  );
  fillRect(canvas, { x: 8, y: 8, width: 7, height: 1 }, INK);
  return finish(canvas, INK, { height: 3 });
}

function drawScales(frame) {
  const canvas = createCanvas(38, 44);
  paintBlock(canvas, { x: 4, y: 24, width: 29, top: 6, front: 9 }, WOOD);
  paintColumn(canvas, { x: 17, y: 8, width: 3, height: 19 }, { ramp: GOLD, flutes: 0 });
  const tilt = frame === 0 ? 2 : -1;
  line(canvas, { x: 7, y: 9 + tilt }, { x: 30, y: 9 - tilt }, GOLD[3]);
  line(canvas, { x: 7, y: 10 + tilt }, { x: 30, y: 10 - tilt }, GOLD[1]);
  [
    { x: 7, y: 9 + tilt },
    { x: 30, y: 9 - tilt },
  ].forEach(({ x, y }) => {
    [-4, 4].forEach((dx) => line(canvas, { x, y }, { x: x + dx, y: y + 9 }, GOLD[1]));
    fillRect(canvas, { x: x - 5, y: y + 9, width: 11, height: 2 }, GOLD[2]);
    fillRect(canvas, { x: x - 2, y: y + 7, width: 5, height: 2 }, RED[3]);
  });
  return finish(canvas, INK, { height: 3 });
}

function drawSacks() {
  const canvas = createCanvas(38, 32);
  [
    { x: 9, y: 19, ramp: PLASTER, fill: RED },
    { x: 27, y: 20, ramp: PLASTER, fill: GREEN },
    { x: 18, y: 16, ramp: CAP, fill: GOLD },
  ].forEach(({ x, y, ramp, fill }) => {
    fillEllipse(canvas, { x, y, radiusX: 8 }, (px, py, nx, ny) =>
      canvas.set(px, py, toneAt(ramp, 0.55 - (nx + ny) * 0.25)),
    );
    fillEllipse(canvas, { x, y: y - 6, radiusX: 6, radiusY: 3 }, (px, py) =>
      canvas.set(px, py, toneAt(fill, 0.4 + hash(px, py, 2301) * 0.5)),
    );
  });
  return finish(canvas, INK, { height: 3 });
}

function drawRolls() {
  const canvas = createCanvas(36, 34);
  [
    { x: 3, y: 18, ramp: RED },
    { x: 14, y: 20, ramp: TEAL },
    { x: 24, y: 18, ramp: PURPLE },
    { x: 9, y: 9, ramp: GREEN },
    { x: 19, y: 9, ramp: GOLD },
  ].forEach(({ x, y, ramp }) => {
    paintColumn(canvas, { x, y, width: 9, height: 10 }, { ramp, flutes: 3 });
    fillEllipse(canvas, { x: x + 4, y: y + 1, radiusX: 4, radiusY: 2 }, (px, py, nx, ny) =>
      canvas.set(px, py, Math.hypot(nx, ny) > 0.5 && Math.hypot(nx, ny) < 0.85 ? ramp[1] : ramp[4]),
    );
  });
  return finish(canvas, INK, { height: 3 });
}

function drawLampString(frame) {
  const canvas = createCanvas(64, 30);
  for (let x = 0; x < 64; x += 1) canvas.set(x, 3 + Math.sin((x / 64) * Math.PI) * 5, WOOD[1]);
  LAMPS.forEach((ramp, index) => {
    const x = 8 + index * 16;
    const y = Math.round(9 + Math.sin((x / 64) * Math.PI) * 5);
    paintOrb(canvas, { x, y, radius: 4 }, ramp);
    fillRect(canvas, { x: x - 1, y: y - 5, width: 3, height: 1 }, GOLD[3]);
    fillRect(canvas, { x: x - 1, y: y + 5, width: 3, height: 1 }, GOLD[2]);
    paintGlow(canvas, { x, y, radius: 8 }, { color: ramp[3], frame: frame + index, alpha: 36 });
  });
  return canvas;
}

function drawFountainPot(frame) {
  const canvas = createCanvas(40, 48);
  paintBlock(canvas, { x: 6, y: 34, width: 27, top: 4, front: 5 }, PLASTER);
  paintColumn(canvas, { x: 16, y: 20, width: 7, height: 16 }, { ramp: PLASTER });
  fillEllipse(canvas, { x: 19, y: 20, radiusX: 13, radiusY: 5 }, (x, y, nx, ny) =>
    canvas.set(
      x,
      y,
      Math.hypot(nx, ny) > 0.8 ? PLASTER[4] : TEAL[(x + y + frame) % 4 === 0 ? 4 : 3],
    ),
  );
  [-1, 0, 1].forEach((side) => {
    for (let step = 0; step < 12; step += 1) {
      const x = 19 + side * step * 0.7;
      const y = 8 + Math.abs(step - 3 - Math.abs(side)) * 1.1;
      canvas.set(x, y, (step + frame) % 3 === 0 ? CREAM : TEAL[4]);
    }
  });
  return finish(canvas, INK, { height: 4 });
}

export function drawBazaar() {
  return composeBiome({
    id: 'bazaar',
    edges: 'straight',
    floor: drawFlagstones({ ramp: TILE, joint: GROUT, seed: 2311, wear: 0.2 }),
    path: drawSlabs({ ramp: GREEN, joint: GREEN[0], seed: 2312, width: 8, height: 8, wear: 0.2 }),
    wall: drawWallTile(CAP),
    passage: [INK, CAP[0], CAP[1], GREEN[0]],
    gate: { ramp: WOOD, band: [RED[0], RED[2], GOLD[3]], ink: INK },
    breakable: drawCrate({ ramp: WOOD, ink: INK, metal: GOLD[3] }),
    frame: drawMasonryFrame({
      ramp: PLASTER,
      cap: CAP,
      joint: PLASTER[1],
      ink: INK,
      trim: CAP[4],
      post: WOOD,
      seed: 2313,
      brick: { width: 24, height: 8 },
      decorate: (canvas) => {
        for (let x = 0; x < canvas.width; x += 1) {
          const y = 27 - Math.abs((x % 8) - 4);
          fillRect(canvas, { x, y, width: 1, height: 2 }, RED[2]);
        }
      },
    }),
    hazard: {
      frameMs: 220,
      bank: 6,
      frames: framesOf(LIQUID_FRAMES, (frame) => drawWaves(frame, { ramp: TEAL, seed: 2314 })),
    },
    props: {
      fruitStall: tall(3, 1, drawStall(GREEN, fruitGoods)),
      potionStall: tall(3, 1, drawStall(PURPLE, potionGoods)),
      jar: tall(1, 1, drawJar(RED)),
      tealJar: tall(1, 1, drawJar(TEAL)),
      scales: tall(2, 1, framesOf(2, drawScales), { frameMs: 1100 }),
      sacks: tall(2, 1, drawSacks()),
      rolls: tall(2, 1, drawRolls()),
      fountain: tall(2, 2, framesOf(4, drawFountainPot), { frameMs: 160 }),
      urn: tall(1, 1, drawUrn({ ramp: GOLD, ink: INK, band: PURPLE[1] })),
      kecleonRug: flat(
        9,
        7,
        drawRug({
          width: 144,
          height: 112,
          field: GREEN,
          trim: [GOLD[1], GOLD[3]],
          ink: INK,
          motif: zigzag,
        }),
      ),
      rug: flat(
        4,
        3,
        drawRug({
          width: 64,
          height: 48,
          field: PURPLE,
          trim: [GOLD[1], GOLD[3]],
          ink: INK,
          motif: (dx, dy) =>
            Math.abs((Math.abs(dx) + Math.abs(dy)) % 12) < 2 ? TEAL[3] : undefined,
        }),
      ),
      lampString: flat(4, 2, framesOf(4, drawLampString), { frameMs: 320 }),
      banner: onWall(1, 1, drawBanner({ cloth: GREEN, trim: GOLD[2], ink: INK, rod: WOOD[3] }), {
        drop: 10,
      }),
      shield: onWall(1, 1, outline(drawJewel(), INK), { drop: 0 }),
    },
  });
}

function drawJewel() {
  const canvas = createCanvas(16, 16);
  paintOrb(canvas, { x: 7, y: 7, radius: 5 }, GOLD);
  paintOrb(canvas, { x: 7, y: 7, radius: 2 }, RED);
  return canvas;
}
