import { createCanvas, fillEllipse, fillRect, outline } from '../../capsuleArt/pixelCanvas.js';
import { drawRows, eachPixel, toneAt } from '../brush.js';
import { PLANT } from './palette.js';

const { rubber, volt, amber, steel, ink, shadow } = PLANT;
const SIZE = 16;
const HALF_CABLE = 2;
const PULSE_GAP = 16;
const SIDES = [
  { bit: 1, x: 6, y: 0, width: 4, height: 8 },
  { bit: 2, x: 8, y: 6, width: 8, height: 4 },
  { bit: 4, x: 6, y: 8, width: 4, height: 8 },
  { bit: 8, x: 0, y: 6, width: 8, height: 4 },
];
export const CABLE_PHASES = 4;
export const CABLE_SHAPES = 16;

function cableTone(canvas, { x, y }, across, along, phase) {
  const travel = (along + PULSE_GAP * 2 - (phase * PULSE_GAP) / CABLE_PHASES) % PULSE_GAP;
  if (across === 1 || across === 2) {
    const core = travel < 3 ? volt[4] : travel < 6 ? volt[2] : volt[1];
    canvas.set(x, y, across === 1 ? core : travel < 5 ? volt[2] : volt[0]);
    return;
  }
  canvas.set(x, y, across === 0 ? rubber[2] : rubber[0]);
}

function paintJoint(canvas) {
  fillRect(canvas, { x: 4, y: 4, width: 8, height: 8 }, ink);
  fillRect(canvas, { x: 5, y: 5, width: 6, height: 6 }, steel[3]);
  fillRect(canvas, { x: 5, y: 5, width: 6, height: 1 }, steel[5]);
  fillRect(canvas, { x: 7, y: 7, width: 2, height: 2 }, volt[3]);
}

export function drawCable(shape, phase) {
  const canvas = createCanvas(SIZE, SIZE);
  const open = SIDES.filter(({ bit }) => shape & bit);
  open.forEach((side) => {
    const isUpright = side.width === HALF_CABLE * 2;
    eachPixel(side, (x, y, column, row) =>
      cableTone(canvas, { x, y }, isUpright ? column : row, isUpright ? y : x, phase),
    );
    if (isUpright) return;
    fillRect(canvas, { x: side.x, y: 10, width: side.width, height: 1 }, shadow, 90);
  });
  const isStraight = shape === 5 || shape === 10;
  if (!isStraight) paintJoint(canvas);
  return canvas;
}

const BOLT = [
  '......bbbb..',
  '.....bbbb...',
  '....bbbb....',
  '...bbbb.....',
  '..bbbbbbbb..',
  '.bbbbbbbb...',
  '.....bbb....',
  '....bbb.....',
  '....bb......',
  '...bb.......',
  '...b........',
];
const BOLT_SCALE = 2;

export function drawEmblem(frame) {
  const canvas = createCanvas(48, 48);
  const glow = [0, 1, 2, 1][frame];
  fillEllipse(canvas, { x: 23, y: 23, radiusX: 23 }, (x, y) => canvas.set(x, y, steel[1]));
  fillEllipse(canvas, { x: 23, y: 23, radiusX: 21 }, (x, y) => canvas.set(x, y, volt[glow]));
  fillEllipse(canvas, { x: 23, y: 23, radiusX: 19 }, (x, y, nx, ny) =>
    canvas.set(x, y, toneAt(steel.slice(1, 5), 0.5 - (nx + ny) * 0.3)),
  );
  fillEllipse(canvas, { x: 23, y: 23, radiusX: 16 }, (x, y) => canvas.set(x, y, steel[2]));
  const wide = BOLT.flatMap((row) => {
    const doubled = [...row].map((cell) => cell.repeat(BOLT_SCALE)).join('');
    return Array.from({ length: BOLT_SCALE }, () => doubled);
  });
  drawRows(canvas, { x: 13, y: 14 }, wide, { b: amber[0] });
  drawRows(canvas, { x: 12, y: 12 }, wide, { b: amber[2 + Math.min(1, glow)] });
  [0, 1, 2, 3].forEach((quarter) => {
    const x = quarter % 2 === 0 ? 7 : 38;
    const y = quarter < 2 ? 7 : 38;
    fillRect(canvas, { x, y, width: 2, height: 2 }, steel[5]);
  });
  return canvas;
}

export function drawMonitor(frame) {
  const canvas = createCanvas(22, 16);
  fillRect(canvas, { x: 1, y: 1, width: 20, height: 13 }, steel[3]);
  fillRect(canvas, { x: 1, y: 1, width: 20, height: 1 }, steel[5]);
  fillRect(canvas, { x: 3, y: 3, width: 16, height: 9 }, volt[0]);
  for (let bar = 0; bar < 5; bar += 1) {
    const tall = 2 + ((bar * 3 + frame * 2) % 6);
    const color = tall > 5 ? amber[3] : volt[2];
    fillRect(canvas, { x: 4 + bar * 3, y: 11 - tall, width: 2, height: tall }, color);
  }
  return outline(canvas, ink);
}

export function drawLamp(frame) {
  const canvas = createCanvas(32, 34);
  const strength = [26, 34, 30][frame];
  fillEllipse(canvas, { x: 15, y: 18, radiusX: 15 }, (x, y) =>
    canvas.set(x, y, amber[3], strength),
  );
  fillEllipse(canvas, { x: 15, y: 13, radiusX: 9 }, (x, y) =>
    canvas.set(x, y, amber[3], strength * 2),
  );
  fillRect(canvas, { x: 11, y: 6, width: 10, height: 3 }, steel[1]);
  fillRect(canvas, { x: 11, y: 6, width: 10, height: 1 }, steel[4]);
  fillRect(canvas, { x: 12, y: 9, width: 8, height: 6 }, amber[3]);
  fillRect(canvas, { x: 14, y: 10, width: 4, height: 3 }, amber[4]);
  fillRect(canvas, { x: 12, y: 15, width: 8, height: 1 }, amber[1]);
  return canvas;
}
