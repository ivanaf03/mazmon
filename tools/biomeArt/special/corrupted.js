import { createCanvas, fillRect, outline } from '../../capsuleArt/pixelCanvas.js';
import { eachPixel, hash, toneAt } from '../brush.js';
import { composeBiome, flat, framesOf, onWall, tall } from '../kit/biome.js';
import { drawWallTile, finish, paintBlock } from '../kit/decor.js';
import { drawMasonryFrame } from '../kit/frames.js';
import { BLOCK } from '../kit/ground.js';
import { LIQUID_FRAMES } from '../kit/liquid.js';

const INK = 0x07070f;
const DARK = [0x12121f, 0x1a1a2c, 0x23233a, 0x2f2f4c, 0x44446a];
const GRAY = [0x3a3a4a, 0x5b5b6e, 0x838397, 0xb2b2c2, 0xe9e9f2];
const MAGENTA = 0xff2f9e;
const CYAN = 0x26f0ee;
const LIME = 0x8dff3f;
const AMBER = 0xffc52f;
const WHITE = 0xf6f6ff;
const SIGNAL = [MAGENTA, CYAN, LIME, AMBER, WHITE];
const LANE = [0x20203a, 0x2a2a4c, 0x353562, 0x44447a, 0x5e5ea0];
const GLYPHS = ['###.#.##.', '#.###..##', '##.#.####', '.##.##.#.', '#..####.#'];

function drawTiles({ ramp, seed, noise }) {
  const canvas = createCanvas(BLOCK, BLOCK);
  eachPixel({ width: BLOCK, height: BLOCK }, (x, y) => {
    const cell = { column: x >> 3, row: y >> 3 };
    const own = hash(cell.column, cell.row, seed);
    if (own > 1 - noise) {
      const bit = GLYPHS[Math.floor(own * 977) % GLYPHS.length][((x % 8) >> 1) + ((y % 8) >> 1)];
      return canvas.set(x, y, bit === '#' ? ramp[4] : ramp[0]);
    }
    const isSeam = x % 8 === 7 || y % 8 === 7;
    canvas.set(x, y, isSeam ? ramp[0] : toneAt(ramp, 0.3 + own * 0.35));
  });
  for (let index = 0; index < 7; index += 1) {
    const spot = { x: hash(index, 1, seed) * 56, y: hash(index, 2, seed) * 62 };
    const size = { width: 2 + Math.floor(hash(index, 3, seed) * 6), height: 1 };
    fillRect(canvas, { x: Math.floor(spot.x), y: Math.floor(spot.y), ...size }, SIGNAL[index % 3]);
  }
  return canvas;
}

function drawStatic(frame) {
  const canvas = createCanvas(BLOCK, BLOCK);
  eachPixel({ width: BLOCK, height: BLOCK }, (x, y) => {
    const value = hash(x >> 1, (y >> 1) + frame * 53, 3301);
    const band = Math.abs(((y + frame * 11) % BLOCK) - 32) < 4;
    if (value > 0.95) return canvas.set(x, y, SIGNAL[Math.floor(value * 1000) % 4]);
    canvas.set(x, y, toneAt([INK, ...DARK, GRAY[1]], value * 0.75 + (band ? 0.25 : 0)));
  });
  return canvas;
}

function drawMissing(frame) {
  const canvas = createCanvas(40, 72);
  eachPixel({ x: 4, y: 4, width: 32, height: 60 }, (x, y, column, row) => {
    const isBody = column > 15 || row > 27;
    if (!isBody) return;
    const cell = hash(column >> 2, (row >> 2) + (frame === 2 ? 7 : 0), 3302);
    const bit = GLYPHS[Math.floor(cell * 777) % GLYPHS.length][((column % 4) + (row % 4) * 2) % 9];
    canvas.set(x, y, bit === '#' ? toneAt(GRAY, 0.35 + cell * 0.6) : DARK[1]);
  });
  outline(canvas, INK);
  const tear = 14 + frame * 12;
  eachPixel({ x: 2, y: tear, width: 34, height: 3 }, (x, y) => {
    if (canvas.alphaAt(x, y) === 255) canvas.set(x, y, [MAGENTA, CYAN, WHITE][(y - tear) % 3]);
  });
  return finish(canvas, INK, { height: 4 });
}

function drawBrokenBlock(seed) {
  return (frame) => {
    const canvas = createCanvas(24, 34);
    paintBlock(canvas, { x: 3, y: 10, width: 17, top: 7, front: 12 }, LANE);
    eachPixel({ x: 3, y: 10, width: 17, height: 19 }, (x, y, column, row) => {
      if (hash(column >> 1, row >> 1, seed + frame) > 0.88)
        canvas.set(x, y, SIGNAL[(column + row + frame) % SIGNAL.length]);
    });
    const slip = [0, 2, 0, -2][frame];
    [0, 1].forEach((row) =>
      fillRect(canvas, { x: 3 + slip, y: 17 + row, width: 17, height: 1 }, [CYAN, MAGENTA][row]),
    );
    return finish(canvas, INK, { height: 3 });
  };
}

function drawMonitor(frame) {
  const canvas = createCanvas(38, 44);
  paintBlock(canvas, { x: 3, y: 6, width: 31, top: 3, front: 24 }, GRAY);
  eachPixel({ x: 6, y: 11, width: 25, height: 17 }, (x, y, column, row) => {
    const bar = Math.floor(column / 5);
    const isRoll = (row + frame * 5) % 17 < 3;
    canvas.set(
      x,
      y,
      isRoll ? toneAt(GRAY, hash(x, y, frame)) : [WHITE, AMBER, CYAN, LIME, MAGENTA][bar],
    );
  });
  fillRect(canvas, { x: 14, y: 33, width: 9, height: 4 }, GRAY[1]);
  fillRect(canvas, { x: 9, y: 37, width: 19, height: 3 }, GRAY[2]);
  return finish(canvas, INK, { height: 3 });
}

const FIELD = { width: 144, height: 112 };

function drawBrokenField(frame) {
  const canvas = createCanvas(FIELD.width, FIELD.height);
  eachPixel(FIELD, (x, y) => {
    const cell = { column: x >> 3, row: y >> 3 };
    const reach = Math.hypot((cell.column - 8.5) / 9, (cell.row - 6.5) / 7);
    const own = hash(cell.column, cell.row, 3303);
    if (reach > 1.02 - own * 0.35) return;
    const flip = (Math.floor(own * 40) + frame) % 9 === 0;
    const isSeam = x % 8 === 0 || y % 8 === 0;
    const color = flip ? SIGNAL[Math.floor(own * 97) % 4] : toneAt(LANE, own * 0.7);
    canvas.set(x, y, isSeam ? INK : color);
  });
  return canvas;
}

function drawScrap(frame) {
  const canvas = createCanvas(16, 16);
  for (let index = 0; index < 6; index += 1) {
    const x = Math.floor(hash(index, frame, 3304) * 12);
    const y = Math.floor(hash(index, frame + 9, 3304) * 14);
    fillRect(canvas, { x, y, width: 2 + (index % 3), height: 1 + (index % 2) }, SIGNAL[index % 5]);
  }
  return canvas;
}

function drawError(frame) {
  const canvas = createCanvas(32, 16);
  fillRect(canvas, { x: 1, y: 1, width: 30, height: 13 }, DARK[0]);
  [4, 11, 18, 25].forEach((x, index) => {
    const isOn = (index + frame) % 4 !== 0;
    eachPixel({ x, y: 4, width: 4, height: 7 }, (px, py, column, row) => {
      if (isOn && hash(column, row, index + 3305) > 0.35)
        canvas.set(px, py, index % 2 ? CYAN : MAGENTA);
    });
  });
  return outline(canvas, INK);
}

function drawChip() {
  const canvas = createCanvas(16, 16);
  eachPixel({ x: 2, y: 2, width: 12, height: 12 }, (x, y, column, row) => {
    const value = hash(column >> 1, row >> 1, 3306);
    canvas.set(x, y, value > 0.8 ? SIGNAL[Math.floor(value * 50) % 4] : toneAt(GRAY, value));
  });
  return outline(canvas, INK);
}

export function drawCorrupted() {
  return composeBiome({
    id: 'corrupted',
    edges: 'straight',
    floor: drawTiles({ ramp: DARK, seed: 3311, noise: 0.16 }),
    path: drawTiles({ ramp: LANE, seed: 3312, noise: 0.3 }),
    wall: drawWallTile(DARK),
    passage: [INK, DARK[0], DARK[1], LANE[0]],
    gate: { ramp: GRAY, band: [MAGENTA, CYAN, WHITE], ink: INK },
    breakable: drawChip(),
    frame: drawMasonryFrame({
      ramp: LANE,
      cap: DARK,
      joint: INK,
      ink: INK,
      trim: CYAN,
      post: GRAY,
      seed: 3313,
      brick: { width: 8, height: 8 },
      decorate: (canvas) => {
        for (let index = 0; index < 90; index += 1) {
          const x = Math.floor(hash(index, 1, 3314) * canvas.width);
          fillRect(
            canvas,
            { x, y: 17 + Math.floor(hash(index, 2, 3314) * 12), width: 3 + (index % 9), height: 1 },
            SIGNAL[index % 5],
          );
        }
      },
    }),
    hazard: {
      frameMs: 110,
      bank: 4,
      frames: framesOf(LIQUID_FRAMES, drawStatic),
    },
    props: {
      missing: tall(2, 2, framesOf(4, drawMissing), { frameMs: 180 }),
      brokenBlock: tall(1, 1, framesOf(4, drawBrokenBlock(1)), { frameMs: 160 }),
      tornBlock: tall(1, 1, framesOf(4, drawBrokenBlock(40)), { frameMs: 210 }),
      monitor: tall(2, 1, framesOf(4, drawMonitor), { frameMs: 140 }),
      brokenField: flat(9, 7, framesOf(4, drawBrokenField), { frameMs: 260 }),
      scrap: flat(1, 1, framesOf(4, drawScrap), { frameMs: 170 }),
      error: onWall(2, 1, framesOf(4, drawError), { frameMs: 240, drop: 0 }),
    },
  });
}
