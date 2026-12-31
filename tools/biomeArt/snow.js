import { createCanvas, fillEllipse, fillRect, line, outline } from '../capsuleArt/pixelCanvas.js';
import { eachPixel, hash, toneAt } from './brush.js';
import { paintFoliage } from './foliage.js';
import { composeBiome, flat, framesOf, onWall, tall } from './kit/biome.js';
import { drawPine } from './kit/flora.js';
import { drawNaturalFrame, strataFace } from './kit/frames.js';
import { PEBBLES, drawFlagstones, drawSoil } from './kit/ground.js';
import { drawJoined } from './kit/joined.js';
import { LIQUID_FRAMES, drawWaves } from './kit/liquid.js';
import { castShadow, drawBoulder, drawSpikes } from './kit/rock.js';

const INK = 0x1f3350;
const SNOW = [0xc6dbec, 0xd6e6f3, 0xe4eff8, 0xf1f8fc, 0xffffff];
const ICE = [0x3f7fae, 0x65a3cb, 0x93c6e2, 0xc0e2f2, 0xe9f8fd];
const DEEP = [0x12406b, 0x1a5686, 0x26709f, 0x4793bc, 0x92cde0, 0xf4fdff];
const CLIFF = [0x3d5878, 0x557696, 0x7396b2, 0x9ab9cf, 0xc6dce9];
const DRIFT = [0x86a9c6, 0xa4c2d9, 0xc3daea, 0xdcebf5, 0xf0f8fc, 0xffffff];
const PINE = [0x173c45, 0x215460, 0x2f6f70, 0x479084, 0x6fb29c];
const BARK = [0x35241f, 0x523a2f, 0x745543, 0x98755b, 0xbb9a7a];
const SCARF = [0x9f2d3d, 0xd6474c, 0xf47a6a];
const METAL = [0x46586c, 0x7690a5, 0xc2d6e2];
const LANTERN = [0xf0a83c, 0xffe08a];

function snowCap(canvas) {
  for (let x = 0; x < canvas.width; x += 1) {
    let top = 0;
    while (top < canvas.height && canvas.alphaAt(x, top) === 0) top += 1;
    const deep = 3 + Math.round(hash(x >> 1, 0, 801) * 3);
    if (top >= canvas.height * 0.62) continue;
    for (let y = top; y < top + deep; y += 1) canvas.set(x, y, SNOW[y === top + deep - 1 ? 0 : 4]);
  }
}

function drawSnowman() {
  const canvas = createCanvas(30, 42);
  [
    { x: 14, y: 30, radius: 9 },
    { x: 14, y: 17, radius: 6 },
  ].forEach(({ x, y, radius }) =>
    fillEllipse(canvas, { x, y, radiusX: radius }, (px, py, nx, ny) =>
      canvas.set(px, py, toneAt(SNOW, 0.75 - nx * 0.32 - ny * 0.32)),
    ),
  );
  fillRect(canvas, { x: 8, y: 22, width: 13, height: 3 }, SCARF[1]);
  fillRect(canvas, { x: 8, y: 22, width: 13, height: 1 }, SCARF[2]);
  fillRect(canvas, { x: 18, y: 24, width: 3, height: 7 }, SCARF[0]);
  [12, 17].forEach((x) => fillRect(canvas, { x, y: 15, width: 1, height: 2 }, INK));
  line(canvas, { x: 14, y: 18 }, { x: 18, y: 19 }, LANTERN[0]);
  [29, 33].forEach((y) => fillRect(canvas, { x: 13, y, width: 2, height: 2 }, INK));
  fillRect(canvas, { x: 7, y: 10, width: 15, height: 2 }, BARK[0]);
  fillRect(canvas, { x: 10, y: 3, width: 9, height: 7 }, BARK[1]);
  fillRect(canvas, { x: 10, y: 8, width: 9, height: 1 }, SCARF[1]);
  line(canvas, { x: 5, y: 26 }, { x: 0, y: 19 }, BARK[2]);
  line(canvas, { x: 23, y: 26 }, { x: 28, y: 20 }, BARK[2]);
  outline(canvas, INK);
  return castShadow(canvas, INK, { lift: 4, reach: 0.38, height: 3 });
}

function drawIgloo() {
  const canvas = createCanvas(56, 48);
  fillEllipse(canvas, { x: 28, y: 36, radiusX: 24, radiusY: 28 }, (x, y, nx, ny) => {
    if (y > 42) return;
    const row = Math.floor((y + 2) / 6);
    const seam = (y + 2) % 6 === 5 || (x + row * 5) % 11 === 0 ? -0.22 : 0;
    canvas.set(x, y, toneAt(DRIFT, 0.76 - nx * 0.28 - ny * 0.05 + seam));
  });
  fillEllipse(canvas, { x: 28, y: 42, radiusX: 11, radiusY: 15 }, (x, y) => {
    if (y <= 42) canvas.set(x, y, DRIFT[2]);
  });
  fillEllipse(canvas, { x: 28, y: 42, radiusX: 8, radiusY: 12 }, (x, y) => {
    if (y <= 42) canvas.set(x, y, INK);
  });
  outline(canvas, INK);
  return castShadow(canvas, INK, { lift: 6, reach: 0.47, height: 5 });
}

function drawIceCluster() {
  return drawSpikes(
    [
      { x: 19, base: 38, height: 34, width: 12, lean: 1 },
      { x: 9, base: 39, height: 22, width: 10, lean: -4 },
      { x: 29, base: 40, height: 25, width: 11, lean: 5 },
      { x: 15, base: 41, height: 13, width: 8, lean: -2 },
      { x: 24, base: 41, height: 11, width: 8, lean: 2 },
    ],
    {
      size: { width: 40, height: 44 },
      ramp: ICE,
      ink: INK,
      shadow: { lift: 5, reach: 0.44, height: 4 },
    },
  );
}

function drawFrozenPond() {
  const canvas = createCanvas(64, 48);
  fillEllipse(canvas, { x: 31, y: 23, radiusX: 30, radiusY: 21 }, (x, y, nx, ny) => {
    const reach = Math.hypot(nx, ny);
    const streak = (x + y * 2) % 23 < 3 && hash(x >> 3, y >> 2, 811) > 0.4;
    if (reach > 0.93) return canvas.set(x, y, ICE[1]);
    return canvas.set(x, y, streak ? ICE[4] : toneAt([ICE[2], ICE[3]], 0.75 - ny * 0.4));
  });
  [
    [14, 14, 30, 24],
    [30, 24, 26, 36],
    [30, 24, 48, 20],
  ].forEach(([x, y, tx, ty]) => line(canvas, { x, y }, { x: tx, y: ty }, ICE[1]));
  return canvas;
}

function drawSnowLantern(frame) {
  const canvas = createCanvas(24, 32);
  fillRect(canvas, { x: 9, y: 16, width: 6, height: 11 }, CLIFF[2]);
  fillRect(canvas, { x: 9, y: 16, width: 2, height: 11 }, CLIFF[4]);
  fillRect(canvas, { x: 6, y: 9, width: 12, height: 8 }, CLIFF[1]);
  fillRect(canvas, { x: 8, y: 10, width: 8, height: 6 }, LANTERN[frame % 2]);
  fillRect(canvas, { x: 11, y: 10, width: 2, height: 6 }, CLIFF[1]);
  fillRect(canvas, { x: 4, y: 6, width: 16, height: 3 }, SNOW[4]);
  fillRect(canvas, { x: 7, y: 3, width: 10, height: 3 }, SNOW[3]);
  outline(canvas, INK);
  return castShadow(canvas, INK, { lift: 4, reach: 0.38, height: 2 });
}

function drawIcicles() {
  const canvas = createCanvas(32, 20);
  [1, 6, 10, 15, 21, 26].forEach((x, index) => {
    const tall = 8 + Math.floor(hash(index, 0, 821) * 10);
    for (let y = 0; y < tall; y += 1) {
      const wide = Math.max(1, Math.round(4 * (1 - y / tall)));
      for (let dx = 0; dx < wide; dx += 1) canvas.set(x + dx, y, ICE[dx === 0 ? 4 : 2]);
    }
  });
  return outline(canvas, CLIFF[0]);
}

function drawIceCube() {
  const canvas = createCanvas(16, 16);
  eachPixel({ x: 1, y: 2, width: 14, height: 13 }, (x, y, column, row) => {
    const glint = column + row > 5 && column + row < 9;
    canvas.set(x, y, row < 3 ? ICE[4] : glint ? ICE[3] : ICE[row > 10 ? 1 : 2]);
  });
  line(canvas, { x: 9, y: 6 }, { x: 12, y: 12 }, ICE[1]);
  return outline(canvas, INK);
}

function drawIceBridge() {
  const canvas = createCanvas(48, 56);
  eachPixel({ x: 1, y: 1, width: 46, height: 50 }, (x, y, column, row) => {
    const glint = (column + row * 2) % 37 < 4;
    const edge = column < 3 || column > 42;
    canvas.set(
      x,
      y,
      edge ? SNOW[4] : glint ? ICE[4] : ICE[hash(x >> 3, y >> 3, 831) > 0.5 ? 3 : 2],
    );
  });
  fillRect(canvas, { x: 1, y: 51, width: 46, height: 3 }, ICE[1]);
  return outline(canvas, INK);
}

const ICE_WALL = {
  rise: 10,
  ink: INK,
  lit: SNOW[4],
  lip: ICE[1],
  top: (x, y) => SNOW[hash(x >> 1, y >> 1, 841) > 0.6 ? 4 : 3],
  face: (x, row) => ((x + row) % 9 < 2 ? ICE[4] : ICE[row > 6 ? 1 : 2]),
};

export function drawSnow() {
  const floor = drawSoil({
    ramp: SNOW.slice(0, 4),
    seed: 851,
    contrast: 0.5,
    speckle: 0.97,
    details: [
      { count: 8, shapes: PEBBLES, colors: { h: SNOW[4], m: SNOW[1], d: 0xadc8de } },
      { count: 10, shapes: [['h.', '.h']], colors: { h: SNOW[4] } },
    ],
  });
  const path = drawFlagstones({ ramp: CLIFF.slice(2), joint: CLIFF[1], seed: 852, wear: 0.4 });
  const wall = createCanvas(16, 16);
  paintFoliage(wall, [{ x: 8, y: 8, radius: 18 }], { ramp: DRIFT, seed: 853 });
  return composeBiome({
    id: 'snow',
    edges: 'organic',
    floor,
    path,
    wall,
    passage: [INK, CLIFF[0], CLIFF[1], CLIFF[2]],
    gate: { ramp: CLIFF, band: METAL, ink: INK },
    breakable: drawIceCube(),
    frame: drawNaturalFrame({
      ink: INK,
      seed: 854,
      post: BARK,
      rim: { step: 13, size: 12 },
      paintFace: strataFace({ ramp: CLIFF, ink: INK, seed: 855 }),
      paintMass: (canvas, clumps) => paintFoliage(canvas, clumps, { ramp: DRIFT, seed: 856 }),
    }),
    hazard: {
      frameMs: 200,
      bank: 3,
      foam: DEEP[5],
      frames: framesOf(LIQUID_FRAMES, (frame) => drawWaves(frame, { ramp: DEEP, seed: 57 })),
    },
    props: {
      pine: tall(
        2,
        2,
        framesOf(4, (frame) =>
          drawPine(frame, {
            crown: PINE,
            bark: BARK,
            ink: INK,
            seed: 861,
            snow: [SNOW[1], SNOW[4]],
          }),
        ),
        { frameMs: 460 },
      ),
      snowman: tall(1, 1, drawSnowman()),
      igloo: tall(3, 2, drawIgloo()),
      iceCluster: tall(2, 1, drawIceCluster()),
      snowRock: tall(1, 1, drawBoulder({ ramp: CLIFF, ink: INK, seed: 862, topping: snowCap })),
      bigSnowRock: tall(
        2,
        2,
        drawBoulder({ ramp: CLIFF, ink: INK, seed: 863, topping: snowCap }, 2),
      ),
      lantern: tall(1, 1, framesOf(2, drawSnowLantern), { frameMs: 520 }),
      iceWall: tall(1, 1, drawJoined(ICE_WALL), { joins: [] }),
      frozenPond: flat(4, 3, drawFrozenPond()),
      iceBridge: flat(3, 3, drawIceBridge(), { spansHazard: true, drop: 4 }),
      icicles: onWall(2, 1, drawIcicles(), { drop: 2 }),
    },
  });
}
