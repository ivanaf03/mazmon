import { CRYSTAL_CENTER, SHRINE_FRAME, SHRINE_ROWS } from '../../src/game/rest/shrineGeometry.js';
import { REST_ART as ART } from '../../src/game/ui/theme.js';
import {
  createCanvas,
  fillRect,
  litTone,
  outline,
  paste,
  shadeRect,
} from '../capsuleArt/pixelCanvas.js';

const { width, height, glimmers } = SHRINE_FRAME;
const LAST_COLUMN = width - 1;
const CRYSTAL = { halfWidth: 4, halfHeight: 6 };
const BOB = [0, -1, -1];
const ROOF_ROWS = [
  { y: 6, left: 14 },
  { y: 7, left: 12 },
  { y: 8, left: 10 },
  { y: 9, left: 8 },
  { y: 10, left: 6 },
  { y: 11, left: 4 },
  { y: 12, left: 2 },
  { y: 13, left: 1 },
];
const ROOF_MOSS = [
  { x: 11, y: 8, width: 3 },
  { x: 7, y: 10, width: 2 },
  { x: 20, y: 9, width: 3 },
  { x: 25, y: 11, width: 2 },
];
const POSTS = [7, 23];
const POST = { top: 14, bottom: 40, width: 2 };
const INTERIOR = { x: 9, y: 14, width: 14, height: 26 };
const ROPE_Y = 15;
const PAPER_STREAMERS = [11, 20];
const STREAMER = [
  { dx: 0, dy: 1 },
  { dx: 1, dy: 2 },
  { dx: 0, dy: 3 },
];
const SPARKS = {
  off: [],
  dim: [{ x: 11, y: 21 }],
  strong: [
    { x: 11, y: 21 },
    { x: 21, y: 29 },
  ],
  radiant: [
    { x: 11, y: 21 },
    { x: 21, y: 29 },
    { x: 20, y: 19 },
    { x: 12, y: 32 },
  ],
};
const SPARK_SHIFT = [0, 1, -1];

function drawBase(canvas) {
  shadeRect(canvas, { x: 7, y: 40, width: 18, height: 3 }, ART.stone);
  shadeRect(canvas, { x: 4, y: 43, width: 24, height: 4 }, ART.stone);
  fillRect(canvas, { x: 9, y: 40, width: 4, height: 1 }, ART.leaf.mid);
  fillRect(canvas, { x: 21, y: 43, width: 3, height: 1 }, ART.leaf.mid);
}

function drawFrameWood(canvas) {
  fillRect(canvas, INTERIOR, ART.shade);
  POSTS.forEach((x) => {
    fillRect(canvas, { x, y: POST.top, width: 1, height: POST.bottom - POST.top }, ART.wood.light);
    fillRect(
      canvas,
      { x: x + 1, y: POST.top, width: POST.width - 1, height: POST.bottom - POST.top },
      ART.wood.dark,
    );
  });
}

function drawRoof(canvas) {
  ROOF_ROWS.forEach(({ y, left }, index) => {
    const tone = index === ROOF_ROWS.length - 1 ? ART.wood.dark : ART.wood.mid;
    fillRect(canvas, { x: left, y, width: LAST_COLUMN - left * 2 + 1, height: 1 }, tone);
    canvas.set(left, y, ART.wood.light);
  });
  ROOF_MOSS.forEach((patch) => fillRect(canvas, { ...patch, height: 1 }, ART.leaf.light));
}

function drawSprout(canvas) {
  fillRect(canvas, { x: 15, y: 3, width: 2, height: 3 }, ART.wood.mid);
  fillRect(canvas, { x: 11, y: 1, width: 4, height: 2 }, ART.leaf.light);
  fillRect(canvas, { x: 17, y: 0, width: 4, height: 2 }, ART.leaf.mid);
  canvas.set(14, 3, ART.leaf.mid);
  canvas.set(17, 2, ART.leaf.dark);
}

function drawRope(canvas) {
  fillRect(
    canvas,
    { x: POSTS[0], y: ROPE_Y, width: POSTS[1] - POSTS[0] + 2, height: 1 },
    ART.rope.mid,
  );
  PAPER_STREAMERS.forEach((x) =>
    STREAMER.forEach(({ dx, dy }) => canvas.set(x + dx, ROPE_Y + dy, ART.rope.light)),
  );
}

function drawCrystal(canvas, state, glimmer) {
  const tones = ART.crystal[state];
  const centerY = CRYSTAL_CENTER.y + BOB[glimmer];
  for (let dy = -CRYSTAL.halfHeight; dy <= CRYSTAL.halfHeight; dy += 1) {
    const reach = Math.round(CRYSTAL.halfWidth * (1 - Math.abs(dy) / (CRYSTAL.halfHeight + 1)));
    for (let dx = -reach; dx <= reach; dx += 1) {
      const tone = litTone(tones, dx / CRYSTAL.halfWidth, dy / CRYSTAL.halfHeight);
      canvas.set(CRYSTAL_CENTER.x + dx, centerY + dy, dx === 0 ? tones.light : tone);
    }
  }
}

function drawSparks(canvas, state, glimmer) {
  SPARKS[state].forEach(({ x, y }, index) => {
    const shift = SPARK_SHIFT[(glimmer + index) % SPARK_SHIFT.length];
    canvas.set(x, y + shift, ART.spark[state]);
  });
}

function drawFrame(state, glimmer) {
  const canvas = createCanvas(width, height);
  drawBase(canvas);
  drawFrameWood(canvas);
  drawCrystal(canvas, state, glimmer);
  drawRope(canvas);
  drawRoof(canvas);
  drawSprout(canvas);
  const outlined = outline(canvas, ART.outline);
  drawSparks(outlined, state, glimmer);
  return outlined;
}

export function drawRestShrine() {
  const rows = Object.entries(SHRINE_ROWS);
  const sheet = createCanvas(width * glimmers, height * rows.length);
  rows.forEach(([state, row]) => {
    for (let glimmer = 0; glimmer < glimmers; glimmer += 1)
      paste(sheet, drawFrame(state, glimmer), { x: glimmer * width, y: row * height });
  });
  return sheet;
}
