import { createCanvas } from '../../capsuleArt/pixelCanvas.js';
import { eachPixel, softNoise } from '../brush.js';
import { FOREST } from './palette.js';

const SIZE = 64;
export const WATER_FRAMES = 6;
const TURN = Math.PI * 2;

function ripple(x, y, turn) {
  const sway = softNoise(x, y, { cell: 16, period: SIZE, seed: 51 }) * TURN * 1.5;
  const along = Math.sin((TURN * (x + y * 2)) / SIZE + sway + turn);
  const across = Math.sin((TURN * (y * 5 - x)) / SIZE + sway * 1.4 - turn);
  return along * 0.4 + across * 0.6;
}

function waterTone(level) {
  const { water } = FOREST;
  if (level > 0.93) return water[4];
  if (level > 0.72) return water[3];
  if (level > -0.1) return water[2];
  if (level > -0.72) return water[1];
  return water[0];
}

export function drawWater(frame) {
  const canvas = createCanvas(SIZE, SIZE);
  const turn = (TURN * frame) / WATER_FRAMES;
  eachPixel({ width: SIZE, height: SIZE }, (x, y) =>
    canvas.set(x, y, waterTone(ripple(x, y, turn))),
  );
  return canvas;
}
