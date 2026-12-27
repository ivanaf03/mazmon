import { BULB_CENTER, LANTERN_FRAME, LANTERN_ROWS } from '../../src/game/rest/lanternGeometry.js';
import { REST_ART as ART } from '../../src/game/ui/theme.js';
import {
  createCanvas,
  fillEllipse,
  fillRect,
  litTone,
  outline,
  paste,
  shadeRect,
} from '../capsuleArt/pixelCanvas.js';

const { width, height, flickers } = LANTERN_FRAME;
const LAST_COLUMN = width - 1;
const BULB = { ...BULB_CENTER, radiusX: 7, radiusY: 9 };
const FLAME_BOTTOM = 33;
const FLAMES = {
  off: null,
  dim: { height: 7, halfWidth: 1 },
  strong: { height: 10, halfWidth: 2 },
  radiant: { height: 14, halfWidth: 4 },
};
const SWAY = [0, 1, -1];
const STRETCH = [0, -1, 1];
const CORE_SHARE = 0.5;
const LIT_BUDS = { off: 0, dim: 0, strong: 1, radiant: 2 };
const BUDS = [
  { x: 4, y: 31 },
  { x: 6, y: 18 },
];
const BRANCH = [
  { x: 9, y: 39 },
  { x: 8, y: 38 },
  { x: 7, y: 37 },
  { x: 6, y: 36 },
  { x: 6, y: 35 },
  { x: 5, y: 34 },
  { x: 5, y: 33 },
  { x: 5, y: 32 },
  { x: 5, y: 31 },
  { x: 5, y: 30 },
  { x: 5, y: 29 },
  { x: 5, y: 28 },
  { x: 5, y: 27 },
  { x: 5, y: 26 },
  { x: 5, y: 25 },
  { x: 5, y: 24 },
  { x: 6, y: 23 },
  { x: 6, y: 22 },
  { x: 6, y: 21 },
  { x: 7, y: 20 },
  { x: 7, y: 19 },
  { x: 8, y: 18 },
  { x: 9, y: 17 },
];
const LEAF_ROWS = [
  { y: 8, left: 14 },
  { y: 9, left: 12 },
  { y: 10, left: 10 },
  { y: 11, left: 8 },
  { y: 12, left: 6 },
  { y: 13, left: 4 },
  { y: 14, left: 3 },
  { y: 15, left: 3, right: 12 },
  { y: 16, left: 4, right: 8 },
  { y: 17, left: 5, right: 6 },
];
const LEAF_VEIN_OFFSET = 3;
const MOSS = [
  { x: 9, y: 39, width: 4 },
  { x: 9, y: 40, width: 2 },
  { x: 19, y: 39, width: 3 },
  { x: 7, y: 43, width: 3 },
  { x: 22, y: 43, width: 3 },
  { x: 23, y: 44, width: 2 },
];

function setMirrored(canvas, { x, y }, leftColor, rightColor = leftColor) {
  canvas.set(x, y, leftColor);
  canvas.set(LAST_COLUMN - x, y, rightColor);
}

function drawPedestal(canvas) {
  shadeRect(canvas, { x: 9, y: 39, width: 14, height: 4 }, ART.stone);
  shadeRect(canvas, { x: 7, y: 43, width: 18, height: 4 }, ART.stone);
  MOSS.forEach((patch) => fillRect(canvas, { ...patch, height: 1 }, ART.leaf.mid));
}

function drawBranches(canvas) {
  BRANCH.forEach(({ x, y }) => {
    setMirrored(canvas, { x, y }, ART.wood.light, ART.wood.mid);
    setMirrored(canvas, { x: x + 1, y }, ART.wood.mid, ART.wood.dark);
  });
}

function drawBulb(canvas, state) {
  const tones = ART.glass[state];
  fillEllipse(canvas, BULB, (x, y, nx, ny) =>
    canvas.set(x, y, Math.hypot(nx, ny) > 0.8 ? tones.dark : litTone(tones, nx, ny)),
  );
}

function drawTeardrop(canvas, { flameHeight, halfWidth, sway }, color) {
  for (let step = 0; step < flameHeight; step += 1) {
    const rise = step / flameHeight;
    const reach = Math.round(halfWidth * Math.min(1, 1.5 * (1 - rise)));
    const center = BULB.x + Math.round(sway * rise);
    fillRect(
      canvas,
      { x: center - reach, y: FLAME_BOTTOM - step, width: reach * 2, height: 1 },
      color,
    );
  }
}

function drawFlame(canvas, state, flicker) {
  const flame = FLAMES[state];
  if (!flame) return;
  const flameHeight = flame.height + STRETCH[flicker];
  const sway = SWAY[flicker] * flame.halfWidth;
  drawTeardrop(canvas, { flameHeight, halfWidth: flame.halfWidth, sway }, ART.flame[state].outer);
  drawTeardrop(
    canvas,
    {
      flameHeight: Math.ceil(flameHeight * CORE_SHARE),
      halfWidth: Math.max(1, Math.round(flame.halfWidth * CORE_SHARE)),
      sway: 0,
    },
    ART.flame[state].core,
  );
}

function drawShine(canvas, state) {
  const { light } = ART.glass[state];
  [
    { x: 12, y: 20 },
    { x: 11, y: 21 },
    { x: 11, y: 22 },
  ].forEach(({ x, y }) => canvas.set(x, y, light));
}

function drawLeaves(canvas) {
  LEAF_ROWS.forEach(({ y, left, right = width / 2 - 1 }) => {
    for (let x = left; x <= right; x += 1) {
      const isVein = x === left + LEAF_VEIN_OFFSET;
      const isEdge = x === left;
      const lit = isEdge || isVein ? ART.leaf.light : ART.leaf.mid;
      const shaded = isEdge ? ART.leaf.mid : ART.leaf.dark;
      setMirrored(canvas, { x, y }, lit, isVein ? ART.leaf.mid : shaded);
    }
  });
}

function drawSprout(canvas) {
  fillRect(canvas, { x: 15, y: 4, width: 2, height: 4 }, ART.wood.mid);
  fillRect(canvas, { x: 11, y: 2, width: 4, height: 2 }, ART.leaf.light);
  fillRect(canvas, { x: 17, y: 1, width: 4, height: 2 }, ART.leaf.mid);
  canvas.set(16, 3, ART.wood.light);
  canvas.set(14, 4, ART.leaf.mid);
  canvas.set(17, 3, ART.leaf.dark);
}

function drawBuds(canvas, state) {
  BUDS.forEach(({ x, y }, index) => {
    const tones = index < LIT_BUDS[state] ? ART.flame[state] : ART.bud;
    [x, LAST_COLUMN - x - 1].forEach((left) => {
      fillRect(canvas, { x: left, y, width: 2, height: 2 }, tones.outer);
      canvas.set(left, y, tones.core);
    });
  });
}

function drawFrame(state, flicker) {
  const canvas = createCanvas(width, height);
  drawPedestal(canvas);
  drawBulb(canvas, state);
  drawFlame(canvas, state, flicker);
  drawShine(canvas, state);
  drawBranches(canvas);
  drawLeaves(canvas);
  drawSprout(canvas);
  drawBuds(canvas, state);
  return outline(canvas, ART.outline);
}

export function drawRestLantern() {
  const rows = Object.entries(LANTERN_ROWS);
  const sheet = createCanvas(width * flickers, height * rows.length);
  rows.forEach(([state, row]) => {
    for (let flicker = 0; flicker < flickers; flicker += 1)
      paste(sheet, drawFrame(state, flicker), { x: flicker * width, y: row * height });
  });
  return sheet;
}
