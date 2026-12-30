import { NEST_ART as ART } from '../../src/game/ui/theme.js';
import {
  createCanvas,
  fillEllipse,
  fillRect,
  line,
  litTone,
  outline,
  shadeEllipse,
} from '../capsuleArt/pixelCanvas.js';

const ITEM_SIZE = 30;
const DOME = { x: 15, y: 13, radiusX: 11, radiusY: 10 };
const LIP = { x: 15, y: 21, radiusX: 12, radiusY: 4 };
const HOLES = [
  { x: 15, y: 12, radiusX: 3, radiusY: 3 },
  { x: 7, y: 15, radiusX: 1, radiusY: 2 },
  { x: 23, y: 15, radiusX: 1, radiusY: 2 },
];
const SEAMS = [
  { from: { x: 15, y: 3 }, to: { x: 15, y: 7 } },
  { from: { x: 11, y: 15 }, to: { x: 9, y: 19 } },
  { from: { x: 19, y: 15 }, to: { x: 21, y: 19 } },
];
const SHINE = [
  { x: 9, y: 7 },
  { x: 8, y: 8 },
  { x: 10, y: 6 },
];
const MOUTH = { x: 10, y: 22, width: 10, height: 2 };
const EMPTY_SIZE = { width: 20, height: 16 };
const EMPTY_LIP = { x: 9, y: 11, radiusX: 8, radiusY: 3 };
const EMPTY_DOME = { x: 9, y: 7, radiusX: 7, radiusY: 5 };
const EMPTY_HOLES = [
  { x: 9, y: 6, radiusX: 1, radiusY: 1 },
  { x: 3, y: 8, radiusX: 0, radiusY: 1 },
  { x: 15, y: 8, radiusX: 0, radiusY: 1 },
];
const EMPTY_MOUTH = { x: 6, y: 12, width: 7, height: 1 };

function drawHole(canvas, hole, tones = ART.rim) {
  const rim = { ...hole, radiusX: hole.radiusX + 1, radiusY: hole.radiusY + 1 };
  fillEllipse(canvas, rim, (x, y, nx, ny) => canvas.set(x, y, litTone(tones, nx, ny)));
  fillEllipse(canvas, hole, (x, y) => canvas.set(x, y, ART.hole));
}

export function drawShuckleShell() {
  const canvas = createCanvas(ITEM_SIZE, ITEM_SIZE);
  shadeEllipse(canvas, LIP, ART.rim);
  shadeEllipse(canvas, DOME, ART.shell);
  SEAMS.forEach(({ from, to }) => line(canvas, from, to, ART.shell.dark));
  HOLES.forEach((hole) => drawHole(canvas, hole));
  fillRect(canvas, MOUTH, ART.hole);
  SHINE.forEach(({ x, y }) => canvas.set(x, y, ART.shine));
  return outline(canvas, ART.outline);
}

export function drawEmptyShell() {
  const canvas = createCanvas(EMPTY_SIZE.width, EMPTY_SIZE.height);
  shadeEllipse(canvas, EMPTY_LIP, ART.bleached);
  shadeEllipse(canvas, EMPTY_DOME, ART.bleached);
  EMPTY_HOLES.forEach((hole) => drawHole(canvas, hole, ART.bleached));
  fillRect(canvas, EMPTY_MOUTH, ART.hole);
  return outline(canvas, ART.outline);
}
