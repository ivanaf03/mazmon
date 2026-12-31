import { createCanvas, fillRect } from '../capsuleArt/pixelCanvas.js';
import { eachPixel, toneAt } from './brush.js';

const SIZE = 16;
const BAR = 5;

export function drawPassage(ramp) {
  const canvas = createCanvas(SIZE, SIZE);
  eachPixel({ width: SIZE, height: SIZE }, (x, y) => canvas.set(x, y, toneAt(ramp, y / SIZE)));
  return canvas;
}

export function drawGate({ ramp, band, ink }, isUpright) {
  const canvas = createCanvas(SIZE, SIZE);
  eachPixel({ width: SIZE, height: SIZE }, (x, y) => {
    const across = (isUpright ? x : y) % BAR;
    const color = across === BAR - 1 ? ink : toneAt(ramp, 0.85 - across * 0.2);
    canvas.set(x, y, color);
  });
  const along = isUpright
    ? { x: 0, y: 6, width: SIZE, height: 4 }
    : { x: 6, y: 0, width: 4, height: SIZE };
  fillRect(canvas, along, band[1]);
  const lit = isUpright ? { ...along, height: 1 } : { ...along, width: 1 };
  fillRect(canvas, lit, band[2]);
  const dark = isUpright ? { ...along, y: 9, height: 1 } : { ...along, x: 9, width: 1 };
  fillRect(canvas, dark, band[0]);
  return canvas;
}
