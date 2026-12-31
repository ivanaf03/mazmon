import { createCanvas, fillEllipse, fillRect, line, outline } from '../capsuleArt/pixelCanvas.js';
import { eachPixel, hash, toneAt } from './brush.js';
import { composeBiome, flat, framesOf, onWall, tall } from './kit/biome.js';
import { FLAME_FRAMES, drawBrazier, paintFlame, paintGlow } from './kit/fire.js';
import { drawDeadTree } from './kit/flora.js';
import { drawNaturalFrame, strataFace } from './kit/frames.js';
import { CRACKS, PEBBLES, drawFlagstones, drawSoil } from './kit/ground.js';
import { drawJoined } from './kit/joined.js';
import { LIQUID_FRAMES, drawMagma } from './kit/liquid.js';
import { castShadow, drawBoulder, drawSpikes, paintRock } from './kit/rock.js';
import { drawUrn } from './kit/stone.js';

const INK = 0x160e12;
const ASH = [0x3a2c2f, 0x463538, 0x524042, 0x604c4b, 0x745d58];
const STONE = [0x4d3a38, 0x5f4a45, 0x745b52, 0x8a6f62, 0xa58878];
const BASALT = [0x1e1519, 0x2e2126, 0x433036, 0x5b4346, 0x7a5d5a];
const LAVA = [0x6e1a14, 0xa62c16, 0xd84a18, 0xf47a22, 0xfdb63a, 0xfff0a0];
const OBSIDIAN = [0x120d18, 0x231a2e, 0x3b2d4c, 0x5f4c77, 0xa593c4];
const METAL = [0x2a2226, 0x4a3b3c, 0x6f5a55, 0x9a8072, 0xc9ad93];
const CLAY = [0x6b2a1c, 0x963f26, 0xbd5a34, 0xd97b4b, 0xeea377];

function glowCracks(seed, count) {
  return (canvas) => {
    for (let index = 0; index < count; index += 1) {
      let x = canvas.width * (0.25 + hash(index, 1, seed) * 0.5);
      let y = canvas.height * (0.3 + hash(index, 2, seed) * 0.3);
      for (let step = 0; step < 6; step += 1) {
        const next = { x: x + (hash(index, step, seed + 1) - 0.5) * 7, y: y + 2 };
        if (canvas.alphaAt(Math.round(next.x), Math.round(next.y)) === 0) break;
        line(canvas, { x, y }, next, LAVA[step % 2 === 0 ? 4 : 3]);
        ({ x, y } = next);
      }
    }
  };
}

function drawVent(frame) {
  const canvas = createCanvas(44, 60);
  const clumps = [
    { x: 22, y: 46, radius: 17, squash: 0.62 },
    { x: 12, y: 49, radius: 8, squash: 0.7, front: 0.3 },
    { x: 33, y: 49, radius: 8, squash: 0.7, front: 0.3 },
    { x: 22, y: 40, radius: 12, squash: 0.7, front: 0.15 },
  ];
  paintRock(canvas, clumps, { ramp: BASALT, seed: 701 });
  glowCracks(702, 5)(canvas);
  fillEllipse(canvas, { x: 22, y: 34, radiusX: 9, radiusY: 3 }, (x, y) =>
    canvas.set(x, y, LAVA[1]),
  );
  fillEllipse(canvas, { x: 22, y: 34, radiusX: 6, radiusY: 2 }, (x, y) =>
    canvas.set(x, y, LAVA[4]),
  );
  outline(canvas, INK);
  castShadow(canvas, INK, { lift: 5, reach: 0.44, height: 5 });
  paintFlame(canvas, { x: 22, y: 35, width: 14, height: 22 }, { frame });
  paintGlow(canvas, { x: 22, y: 28, radius: 20 }, { color: LAVA[3], frame });
  return canvas;
}

function drawFissure(frame) {
  const canvas = createCanvas(48, 16);
  let y = 8;
  for (let x = 1; x < 47; x += 1) {
    y += (hash(x >> 1, 0, 711) - 0.5) * 1.8;
    y = Math.min(11, Math.max(5, y));
    const half = Math.sin((x / 47) * Math.PI) * 3;
    for (let dy = -half - 1; dy <= half + 1; dy += 1) {
      const share = Math.abs(dy) / (half + 1);
      const heat = 1 - share + Math.sin((x / 47) * Math.PI * 4 + (frame * Math.PI) / 2) * 0.16;
      canvas.set(x, y + dy, share > 0.8 ? INK : toneAt(LAVA, heat));
    }
  }
  return canvas;
}

function drawObsidian() {
  return drawSpikes(
    [
      { x: 19, base: 38, height: 32, width: 13, lean: 2 },
      { x: 9, base: 39, height: 20, width: 10, lean: -4 },
      { x: 29, base: 40, height: 23, width: 11, lean: 5 },
      { x: 18, base: 41, height: 14, width: 9, lean: -1 },
    ],
    {
      size: { width: 40, height: 44 },
      ramp: OBSIDIAN,
      ink: INK,
      shadow: { lift: 5, reach: 0.44, height: 4 },
    },
  );
}

function drawSkull() {
  const canvas = createCanvas(34, 26);
  const bone = [0x8d7b64, 0xb7a486, 0xdccdac, 0xf6ecd2];
  fillEllipse(canvas, { x: 16, y: 11, radiusX: 9, radiusY: 8 }, (x, y, nx, ny) =>
    canvas.set(x, y, toneAt(bone, 0.7 - nx * 0.25 - ny * 0.25)),
  );
  fillRect(canvas, { x: 11, y: 16, width: 11, height: 6 }, bone[2]);
  [
    [7, 6, 1, 1],
    [25, 6, 31, 1],
  ].forEach(([x, y, tx, ty]) =>
    [0, 1, 2].forEach((side) =>
      line(canvas, { x, y: y + side }, { x: tx, y: ty + side * 0.4 }, bone[3 - side]),
    ),
  );
  [12, 20].forEach((x) =>
    fillEllipse(canvas, { x, y: 12, radiusX: 2 }, (px, py) => canvas.set(px, py, INK)),
  );
  [13, 16, 19].forEach((x) => fillRect(canvas, { x, y: 18, width: 1, height: 4 }, INK));
  outline(canvas, INK);
  return castShadow(canvas, INK, { lift: 3, reach: 0.4, height: 2 });
}

function drawLavafall(frame) {
  const canvas = createCanvas(16, 32);
  eachPixel({ width: 16, height: 32 }, (x, y) => {
    const edge = 2 + Math.round(hash(y >> 2, 0, 721) * 2);
    if (x < edge || x > 15 - edge) return;
    const flow = hash(x, (y - frame * 4 + 64) >> 2, 722);
    canvas.set(x, y, y > 28 ? LAVA[5] : toneAt(LAVA, 0.35 + flow * 0.5));
  });
  outline(canvas, INK);
  paintGlow(canvas, { x: 8, y: 26, radius: 9 }, { color: LAVA[3], frame });
  return canvas;
}

function drawCauseway() {
  const canvas = createCanvas(48, 58);
  eachPixel({ x: 1, y: 1, width: 46, height: 50 }, (x, y, column, row) => {
    const moved = column + (Math.floor(row / 10) % 2) * 8;
    const seam = row % 10 === 9 || moved % 16 === 15;
    const own = (hash(moved >> 4, Math.floor(row / 10), 731) - 0.5) * 0.3;
    canvas.set(x, y, seam ? INK : toneAt(STONE, 0.55 + own + (row % 10 === 0 ? 0.2 : 0)));
  });
  fillRect(canvas, { x: 1, y: 51, width: 46, height: 4 }, BASALT[1]);
  return outline(canvas, INK);
}

const RAMPART = {
  rise: 10,
  ink: INK,
  lit: BASALT[4],
  lip: BASALT[1],
  top: (x, y) => BASALT[hash(x >> 1, y >> 1, 741) > 0.55 ? 3 : 2],
  face: (x, row) =>
    hash(x >> 1, row >> 1, 742) > 0.86
      ? LAVA[3]
      : BASALT[hash(x >> 2, row >> 1, 743) > 0.5 ? 1 : 0],
};

export function drawVolcano() {
  const floor = drawSoil({
    ramp: ASH,
    seed: 751,
    details: [
      { count: 9, shapes: CRACKS, colors: { d: BASALT[0] } },
      { count: 10, shapes: PEBBLES, colors: { h: STONE[3], m: STONE[1], d: BASALT[0] } },
      { count: 6, shapes: [['h']], colors: { h: LAVA[3] } },
    ],
  });
  const path = drawFlagstones({ ramp: STONE, joint: BASALT[1], seed: 761 });
  const wall = createCanvas(16, 16);
  paintRock(wall, [{ x: 8, y: 8, radius: 16 }], { ramp: BASALT, seed: 762 });
  return composeBiome({
    id: 'volcano',
    edges: 'organic',
    floor,
    path,
    wall,
    passage: [INK, BASALT[0], BASALT[2], STONE[1]],
    gate: { ramp: METAL, band: [LAVA[0], LAVA[2], LAVA[4]], ink: INK },
    breakable: drawUrn({ ramp: CLAY, ink: INK, band: LAVA[4] }),
    frame: drawNaturalFrame({
      ink: INK,
      seed: 763,
      post: METAL,
      rim: { step: 13, size: 12 },
      paintFace: strataFace({ ramp: BASALT.slice(0, 4), ink: LAVA[1], seed: 764 }),
      paintMass: (canvas, clumps) => paintRock(canvas, clumps, { ramp: BASALT, seed: 765 }),
    }),
    hazard: {
      frameMs: 210,
      bank: 3,
      foam: LAVA[5],
      frames: framesOf(LIQUID_FRAMES, (frame) => drawMagma(frame, { ramp: LAVA })),
    },
    props: {
      vent: tall(2, 2, framesOf(FLAME_FRAMES, drawVent), { frameMs: 120 }),
      obsidian: tall(2, 1, drawObsidian()),
      rock: tall(1, 1, drawBoulder({ ramp: BASALT, ink: INK, seed: 771 })),
      moltenRock: tall(
        2,
        2,
        drawBoulder({ ramp: BASALT, ink: INK, seed: 772, topping: glowCracks(773, 7) }, 2),
      ),
      brazier: tall(
        1,
        1,
        framesOf(FLAME_FRAMES, (frame) => drawBrazier(frame, { metal: METAL, ink: INK })),
        {
          frameMs: 120,
        },
      ),
      charredTree: tall(1, 1, drawDeadTree({ bark: BASALT, ink: INK, seed: 774 })),
      rampart: tall(1, 1, drawJoined(RAMPART), { joins: [] }),
      skull: tall(2, 1, drawSkull()),
      fissure: flat(3, 1, framesOf(4, drawFissure), { frameMs: 240 }),
      causeway: flat(3, 3, drawCauseway(), { spansHazard: true, drop: 5 }),
      lavafall: onWall(1, 1, framesOf(4, drawLavafall), { frameMs: 130, drop: 0 }),
    },
  });
}
