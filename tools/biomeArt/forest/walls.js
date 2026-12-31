import { createCanvas, fillRect, outline, paste } from '../../capsuleArt/pixelCanvas.js';
import { eachPixel, hash, toneAt } from '../brush.js';
import { paintFoliage } from '../foliage.js';
import { FRAME_SIZE, splitFrame } from '../roomFrame.js';
import { FOREST } from './palette.js';

const { width, height } = FRAME_SIZE;
const { bark, ink, leaves, crown, wood } = FOREST;
const STEP = 11;
const TRUNK_TOP = 14;
const TRUNK_BOTTOM = 31;
const TRUNK_SPACING = 21;
const POST = 5;

function jitter(index, seed, range) {
  return (hash(index, 0, seed) - 0.5) * range;
}

function along(length, build) {
  return Array.from({ length: Math.ceil(length / STEP) + 1 }, (unused, index) =>
    build(index * STEP + jitter(index, 130, 5), index),
  );
}

function crownClumps() {
  const top = along(width, (x, index) => ({ x, y: 7 + jitter(index, 131, 5), radius: 11 }));
  const highlights = along(width, (x, index) => ({
    x: x + 5,
    y: 2 + jitter(index, 132, 5),
    radius: 9,
    front: 0.3,
    lift: 0.05,
  }));
  const left = along(height, (y, index) => ({
    x: 2 + jitter(index, 133, 3),
    y,
    radius: 10 + hash(index, 1, 133) * 4,
    front: y / height,
  }));
  const right = along(height, (y, index) => ({
    x: width - 2 + jitter(index, 134, 3),
    y,
    radius: 10 + hash(index, 1, 134) * 4,
    front: y / height,
  }));
  const bottom = along(width, (x, index) => ({
    x,
    y: height - 3 + jitter(index, 135, 3),
    radius: 11 + hash(index, 1, 135) * 4,
    front: 1,
    lift: 0.04,
  }));
  return [...top, ...highlights, ...left, ...right, ...bottom];
}

function paintTrunks(canvas) {
  fillRect(canvas, { x: 0, y: TRUNK_TOP, width, height: TRUNK_BOTTOM - TRUNK_TOP + 1 }, ink);
  for (let x = 4; x < width; x += TRUNK_SPACING) {
    const trunk = 11 + Math.floor(hash(x, 2, 140) * 5);
    const left = x + Math.floor(jitter(x, 141, 6));
    eachPixel({ x: left, y: TRUNK_TOP, width: trunk, height: 18 }, (px, py, column) => {
      const groove = hash(px, Math.floor(py / 6), 142) > 0.75 ? -0.2 : 0;
      const shade = py < TRUNK_TOP + 8 ? -0.25 : 0;
      canvas.set(px, py, toneAt(bark, 0.8 - (column / trunk) * 0.65 + groove + shade));
    });
  }
}

function paintUndergrowth(canvas) {
  const layer = createCanvas(width, height);
  const clumps = along(width, (x, index) => ({
    x: x + 3,
    y: 32,
    radius: 3 + hash(index, 3, 143) * 4,
  }));
  paintFoliage(layer, clumps, { ramp: leaves, seed: 144 });
  eachPixel({ x: 0, y: 34, width, height: height - 34 }, (x, y) => layer.clear(x, y));
  paste(canvas, layer);
}

function paintPosts(canvas, side, gap) {
  const isVertical = side === 'north' || side === 'south';
  const spots = isVertical
    ? [gap.x - POST, gap.x + gap.width].map((x) => ({ x, y: gap.y - 2, width: POST, height: 20 }))
    : [gap.y - POST, gap.y + gap.height].map((y) => ({ x: gap.x, y, width: 19, height: POST }));
  spots.forEach((post) => {
    fillRect(canvas, post, ink);
    const inner = { x: post.x + 1, y: post.y + 1, width: post.width - 2, height: post.height - 2 };
    fillRect(canvas, inner, wood[2]);
    fillRect(canvas, isVertical ? { ...inner, width: 1 } : { ...inner, height: 1 }, wood[4]);
  });
}

export function drawForestFrame() {
  const canvas = createCanvas(width, height);
  paintTrunks(canvas);
  paintUndergrowth(canvas);
  const canopy = createCanvas(width, height);
  paintFoliage(canopy, crownClumps(), { ramp: crown, seed: 145 });
  outline(canopy, ink);
  paste(canvas, canopy);
  return splitFrame(canvas, paintPosts);
}

export function drawThicket() {
  const canvas = createCanvas(16, 16);
  const clumps = [-8, 8, 24].flatMap((x) => [-8, 8, 24].map((y) => ({ x, y, radius: 12 })));
  paintFoliage(canvas, clumps, { ramp: leaves, seed: 146 });
  return canvas;
}

export function drawVine(frame) {
  const canvas = createCanvas(16, 28);
  const sway = [0, 1, 0, -1][frame];
  [3, 8, 12].forEach((x, strand) => {
    const length = 14 + Math.floor(hash(strand, 0, 147) * 11);
    for (let y = 0; y < length; y += 1) {
      const px = x + Math.round(sway * (y / length) ** 2);
      canvas.set(px, y, leaves[3]);
      if (y % 3 === strand % 3) canvas.set(px + (y % 2 === 0 ? 1 : -1), y, leaves[5]);
    }
    const tip = x + sway;
    canvas.set(tip, length, FOREST.petals[strand]);
    canvas.set(tip + 1, length, FOREST.petals[strand]);
  });
  return canvas;
}
