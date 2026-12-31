import { createCanvas, paste } from '../capsuleArt/pixelCanvas.js';

const SHEET_WIDTH = 640;
const GAP = 1;

export function packSheet(canvases) {
  const order = [...new Set(canvases)].sort((first, second) => second.height - first.height);
  const places = new Map();
  let x = 0;
  let y = 0;
  let shelf = 0;
  for (const canvas of order) {
    if (x + canvas.width > SHEET_WIDTH) {
      x = 0;
      y += shelf + GAP;
      shelf = 0;
    }
    places.set(canvas, { x, y });
    x += canvas.width + GAP;
    shelf = Math.max(shelf, canvas.height);
  }
  const sheet = createCanvas(SHEET_WIDTH, y + shelf);
  places.forEach((place, canvas) => paste(sheet, canvas, place));
  return { sheet, places };
}
