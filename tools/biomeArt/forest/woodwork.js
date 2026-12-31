import { createCanvas, fillRect } from '../../capsuleArt/pixelCanvas.js';
import { eachPixel, hash, toneAt } from '../brush.js';
import { FOREST } from './palette.js';

const PLANK = 6;
const RAIL = 4;
const { wood, ink } = FOREST;

function plankTone(along, across, seed) {
  const edge = across % PLANK;
  if (edge === PLANK - 1) return ink;
  const plank = Math.floor(across / PLANK);
  const grain = hash(Math.floor(along / 5), across, seed) > 0.8 ? -0.2 : 0;
  const lit = edge === 0 ? 0.2 : 0;
  return toneAt(wood, 0.5 + (hash(plank, 0, seed) - 0.5) * 0.3 + lit + grain);
}

function paintRail(canvas, y) {
  fillRect(canvas, { x: 0, y, width: canvas.width, height: RAIL }, wood[2]);
  fillRect(canvas, { x: 0, y, width: canvas.width, height: 1 }, wood[4]);
  fillRect(canvas, { x: 0, y: y + RAIL - 1, width: canvas.width, height: 1 }, ink);
  for (let x = 2; x < canvas.width; x += 19) {
    fillRect(canvas, { x, y: y - 3, width: 5, height: RAIL + 4 }, ink);
    fillRect(canvas, { x: x + 1, y: y - 2, width: 3, height: RAIL + 2 }, wood[2]);
    fillRect(canvas, { x: x + 1, y: y - 2, width: 3, height: 1 }, wood[4]);
  }
}

export function drawBridge() {
  const canvas = createCanvas(80, 58);
  eachPixel({ x: 0, y: 5, width: 80, height: 48 }, (x, y) =>
    canvas.set(x, y, plankTone(y, x, 111)),
  );
  fillRect(canvas, { x: 0, y: 53, width: 80, height: 3 }, FOREST.shadow, 130);
  paintRail(canvas, 4);
  paintRail(canvas, 50);
  return canvas;
}

export function drawFootbridge() {
  const canvas = createCanvas(32, 40);
  eachPixel({ x: 2, y: 1, width: 28, height: 38 }, (x, y) =>
    canvas.set(x, y, plankTone(x, y, 121)),
  );
  [2, 29].forEach((x) => fillRect(canvas, { x, y: 1, width: 1, height: 38 }, ink));
  [5, 25].forEach((x) => {
    for (let y = 3; y < 38; y += PLANK) canvas.set(x, y, FOREST.metal[1]);
  });
  return canvas;
}
