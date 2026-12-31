import { createCanvas, fillRect, outline, paste } from '../../capsuleArt/pixelCanvas.js';
import { eachPixel, hash, softNoise, toneAt } from '../brush.js';
import { FRAME_SIZE, splitFrame } from '../roomFrame.js';

const { width, height } = FRAME_SIZE;
const TILE = 16;
const FACE_BOTTOM = TILE * 2;
const POST = 5;
const STEP = 11;

export const FACE = { x: 0, y: TILE - 2, width, height: TILE + 2 };

function jitter(index, seed, range) {
  return (hash(index, 0, seed) - 0.5) * range;
}

function along(length, step, build) {
  return Array.from({ length: Math.ceil(length / step) + 1 }, (unused, index) =>
    build(index * step + jitter(index, 130, step / 2), index),
  );
}

export function rimClumps({ seed, step = STEP, size = 11 }) {
  const sized = (index, side) => size * (0.9 + hash(index, side, seed) * 0.4);
  const top = along(width, step, (x, index) => ({
    x,
    y: 5 + jitter(index, seed + 1, 5),
    radius: sized(index, 1),
  }));
  const back = along(width, step, (x, index) => ({
    x: x + step / 2,
    y: 0 + jitter(index, seed + 2, 4),
    radius: sized(index, 2) * 0.85,
    front: 0.25,
    lift: 0.05,
  }));
  const sides = [2, width - 2].flatMap((x, side) =>
    along(height, step, (y, index) => ({
      x: x + jitter(index, seed + 3 + side, 3),
      y,
      radius: sized(index, 3 + side),
      front: y / height,
    })),
  );
  const bottom = along(width, step, (x, index) => ({
    x,
    y: height - 2 + jitter(index, seed + 5, 3),
    radius: sized(index, 5) * 1.08,
    front: 1,
    lift: 0.04,
  }));
  return [...top, ...back, ...sides, ...bottom];
}

function postSpots(side, gap) {
  if (side === 'north' || side === 'south') {
    return [gap.x - POST, gap.x + gap.width].map((x) => ({
      x,
      y: gap.y - 2,
      width: POST,
      height: 20,
    }));
  }
  return [gap.y - POST, gap.y + gap.height].map((y) => ({
    x: gap.x,
    y,
    width: 19,
    height: POST,
  }));
}

function postPainter({ ramp, ink }) {
  return (canvas, side, gap) => {
    postSpots(side, gap).forEach((post) => {
      const isUpright = post.width === POST;
      fillRect(canvas, post, ink);
      eachPixel(
        { x: post.x + 1, y: post.y + 1, width: post.width - 2, height: post.height - 2 },
        (x, y, column, row) => {
          const across = (isUpright ? column : row) / 2;
          const band = (isUpright ? row : column) % 6 === 5 ? -0.3 : 0;
          canvas.set(x, y, toneAt(ramp, 0.85 - across * 0.35 + band));
        },
      );
    });
  };
}

export function drawNaturalFrame({ paintFace, paintMass, ink, post, seed, rim = {} }) {
  const canvas = createCanvas(width, height);
  paintFace(canvas, FACE);
  const mass = createCanvas(width, height);
  paintMass(mass, rimClumps({ seed, ...rim }));
  outline(mass, ink);
  paste(canvas, mass);
  return splitFrame(canvas, postPainter({ ramp: post, ink }));
}

export function strataFace({ ramp, ink, seed, layer = 5 }) {
  return (canvas, area) => {
    eachPixel(area, (x, y, column, row) => {
      const bend = Math.round((softNoise(x, 0, { cell: 16, period: 560, seed }) - 0.5) * 7);
      const band = Math.floor((row + bend + layer * 4) / layer);
      const isCrack = hash(Math.floor((x + bend) / 7), band, seed + 1) > 0.8 && x % 7 === 0;
      const lit = (row + bend + layer * 4) % layer === 0 ? 0.18 : 0;
      const level = 0.4 + (hash(band, 0, seed + 2) - 0.5) * 0.35 + lit - row * 0.008;
      canvas.set(x, y, isCrack ? ink : toneAt(ramp, level));
    });
    fillRect(canvas, { x: 0, y: area.y + area.height - 1, width, height: 1 }, ink);
  };
}

export function trunkFace({ ramp, ink, seed, spacing = 21, girth = 11 }) {
  return (canvas, area) => {
    fillRect(canvas, area, ink);
    for (let x = 4; x < width; x += spacing) {
      const trunk = girth + Math.floor(hash(x, 2, seed) * 5);
      const left = x + Math.floor(jitter(x, seed + 1, 6));
      eachPixel({ ...area, x: left, width: trunk }, (px, py, column, row) => {
        const groove = hash(px, Math.floor(py / 6), seed + 2) > 0.75 ? -0.2 : 0;
        const shade = row < 9 ? -0.25 : 0;
        canvas.set(px, py, toneAt(ramp, 0.8 - (column / trunk) * 0.65 + groove + shade));
      });
    }
  };
}

function brickTone({ x, y }, { ramp, joint, seed, brick }) {
  const row = Math.floor(y / brick.height);
  const moved = x + (row % 2) * (brick.width / 2);
  const dx = moved % brick.width;
  const dy = y % brick.height;
  if (dx === 0 || dy === brick.height - 1) return joint;
  const own = (hash(Math.floor(moved / brick.width), row, seed) - 0.5) * 0.3;
  const lit = dy === 0 ? 0.2 : dx === 1 ? 0.1 : 0;
  return toneAt(ramp, 0.46 + own + lit + (hash(x, y, seed + 1) - 0.5) * 0.08);
}

function capTone({ x, y }, { cap, joint, seed }) {
  const along = y < TILE || y >= height - TILE ? x : y;
  const across = y < TILE || y >= height - TILE ? y : x;
  if (along % 24 === 0) return joint;
  const own = (hash(Math.floor(along / 24), y < TILE ? 0 : 1, seed + 3) - 0.5) * 0.2;
  return toneAt(cap, 0.5 + own + (hash(x, across, seed + 4) - 0.5) * 0.12);
}

const RIM_EDGES = [
  { x: 0, y: TILE, width, height: 1 },
  { x: TILE - 1, y: TILE, width: 1, height: height - TILE * 2 },
  { x: width - TILE, y: TILE, width: 1, height: height - TILE * 2 },
  { x: TILE - 1, y: height - TILE, width: width - TILE * 2 + 2, height: 1 },
];
const RIM_LIGHTS = [
  { x: 0, y: TILE - 1, width, height: 1 },
  { x: TILE - 3, y: TILE, width: 2, height: height - TILE * 2 + 1 },
  { x: width - TILE + 1, y: TILE, width: 2, height: height - TILE * 2 + 1 },
  { x: TILE - 1, y: height - TILE + 1, width: width - TILE * 2 + 2, height: 2 },
];

export function drawMasonryFrame({ ramp, cap, joint, ink, post, seed, trim, decorate, brick }) {
  const canvas = createCanvas(width, height);
  const style = { ramp, cap, joint, seed, brick: brick ?? { width: 16, height: 6 } };
  eachPixel({ width, height }, (x, y) => {
    const isInterior = x >= TILE && x < width - TILE && y >= FACE_BOTTOM && y < height - TILE;
    if (!isInterior) canvas.set(x, y, capTone({ x, y }, style));
  });
  eachPixel({ x: 0, y: TILE, width, height: TILE }, (x, y, column, row) =>
    canvas.set(x, y, brickTone({ x, y: row }, style)),
  );
  decorate?.(canvas);
  RIM_LIGHTS.forEach((area) => fillRect(canvas, area, trim));
  RIM_EDGES.forEach((area) => fillRect(canvas, area, ink));
  fillRect(canvas, { x: 0, y: FACE_BOTTOM - 2, width, height: 2 }, ink);
  return splitFrame(canvas, postPainter({ ramp: post, ink }));
}
