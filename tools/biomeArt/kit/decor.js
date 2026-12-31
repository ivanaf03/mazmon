import {
  createCanvas,
  fillEllipse,
  fillRect,
  outline,
  shadeRect,
} from '../../capsuleArt/pixelCanvas.js';
import { eachPixel, hash, toneAt } from '../brush.js';
import { paintGlow } from './fire.js';
import { castShadow } from './rock.js';
import { paintColumn } from './stone.js';

export function tonesFrom(ramp) {
  return { light: ramp[4], mid: ramp[2], dark: ramp[0] };
}

export function drawWallTile(ramp) {
  const wall = createCanvas(16, 16);
  shadeRect(wall, { x: 0, y: 0, width: 16, height: 16 }, tonesFrom(ramp));
  return wall;
}

export function paintBlock(canvas, { x, y, width, top, front }, ramp) {
  eachPixel({ x, y, width, height: top }, (px, py, column, row) =>
    canvas.set(px, py, row === 0 || column === 0 ? ramp[4] : ramp[3]),
  );
  eachPixel({ x, y: y + top, width, height: front }, (px, py, column, row) => {
    const isEdge = column === 0 ? 0.15 : column === width - 1 ? -0.2 : 0;
    canvas.set(px, py, row === 0 ? ramp[1] : toneAt(ramp, 0.45 + isEdge - (row / front) * 0.2));
  });
}

export function finish(canvas, ink, shadow = {}) {
  outline(canvas, ink);
  return castShadow(canvas, ink, { lift: 4, reach: 0.46, height: 4, ...shadow });
}

export function drawRug({ width, height, field, trim, ink, motif }) {
  const canvas = createCanvas(width, height);
  eachPixel({ width, height }, (x, y) => {
    const edge = Math.min(x, y, width - 1 - x, height - 1 - y);
    if (edge === 0) return canvas.set(x, y, ink);
    if (edge < 3) return canvas.set(x, y, trim[edge === 1 ? 1 : 0]);
    if (edge === 5) return canvas.set(x, y, trim[0]);
    const mark = motif?.(x - width / 2 + 0.5, y - height / 2 + 0.5);
    const grain = (hash(x, y >> 1, 11) - 0.5) * 0.3;
    return canvas.set(x, y, mark ?? toneAt(field, 0.5 + grain));
  });
  return canvas;
}

export function drawBanner({ cloth, trim, ink, rod, mark }) {
  const canvas = createCanvas(14, 26);
  fillRect(canvas, { x: 1, y: 1, width: 12, height: 2 }, rod);
  eachPixel({ x: 2, y: 3, width: 10, height: 20 }, (x, y, column, row) => {
    const tail = row > 14 && Math.abs(column - 4.5) < (row - 14) * 0.9;
    if (tail) return;
    const isTrim = column === 0 || column === 9;
    canvas.set(
      x,
      y,
      isTrim ? trim : toneAt(cloth, 0.7 - column * 0.05 - (row % 5 === 0 ? 0.1 : 0)),
    );
  });
  mark?.(canvas);
  return outline(canvas, ink);
}

const BOOK_WIDTHS = [2, 3, 2, 2, 3, 2, 3, 2, 2, 3];

export function drawShelf({ wood, ink, books, seed = 1, width = 32 }) {
  const canvas = createCanvas(width + 2, 44);
  eachPixel({ x: 1, y: 1, width, height: 38 }, (x, y, column) =>
    canvas.set(x, y, column < 2 || column > width - 3 ? wood[3] : wood[0]),
  );
  [1, 13, 25, 37].forEach((y) => fillRect(canvas, { x: 1, y, width, height: 2 }, wood[4]));
  [3, 15, 27].forEach((top, shelf) => {
    let x = 3;
    for (let index = 0; x < width - 3; index += 1) {
      const book = BOOK_WIDTHS[(index + shelf * 3) % BOOK_WIDTHS.length];
      const ramp = books[Math.floor(hash(index, shelf, seed) * books.length)];
      const rise = Math.floor(hash(index, shelf, seed + 1) * 3);
      const spine = { x, y: top + rise, width: Math.min(book, width - 2 - x), height: 10 - rise };
      if (hash(index, shelf, seed + 2) > 0.12) {
        fillRect(canvas, spine, ramp[1]);
        fillRect(canvas, { ...spine, width: 1 }, ramp[2]);
      }
      x += book;
    }
  });
  return finish(canvas, ink, { height: 3 });
}

export function drawPost({ ramp, ink, light, frame, height = 40 }) {
  const canvas = createCanvas(40, height + 8);
  const top = canvas.height - height;
  paintColumn(canvas, { x: 18, y: top + 10, width: 4, height: height - 15 }, { ramp, flutes: 0 });
  fillRect(canvas, { x: 15, y: canvas.height - 7, width: 10, height: 3 }, ramp[2]);
  fillRect(canvas, { x: 14, y: top, width: 12, height: 2 }, ramp[3]);
  fillRect(canvas, { x: 15, y: top + 2, width: 10, height: 9 }, light[2]);
  fillRect(canvas, { x: 18, y: top + 3, width: 4, height: 7 }, light[3]);
  fillRect(canvas, { x: 14, y: top + 11, width: 12, height: 2 }, ramp[1]);
  outline(canvas, ink);
  castShadow(canvas, ink, { lift: 4, reach: 0.2, height: 3 });
  paintGlow(canvas, { x: 20, y: top + 6, radius: 17 }, { color: light[1], frame, alpha: 30 });
  return canvas;
}

export function drawSteam(frame, { width, height, color, puffs = 7, seed = 1 }) {
  const canvas = createCanvas(width, height);
  for (let puff = 0; puff < puffs; puff += 1) {
    const life = (frame / 6 + hash(puff, 1, seed)) % 1;
    const x = 6 + hash(puff, 2, seed) * (width - 12) + Math.sin(life * 6 + puff) * 3;
    const y = height - 6 - life * (height - 12);
    const radiusX = Math.round(2 + life * 4);
    fillEllipse(canvas, { x: Math.round(x), y: Math.round(y), radiusX }, (px, py) =>
      canvas.set(px, py, color, Math.round(120 * (1 - life))),
    );
  }
  return canvas;
}

export function drawPool(frame, { size, stone, ink, liquid }) {
  const { width, height } = size;
  const canvas = createCanvas(width, height + 4);
  const middle = { x: (width - 1) / 2, y: (height - 1) / 2 };
  eachPixel({ width, height }, (x, y) => {
    const dx = (x - middle.x) / middle.x;
    const dy = (y - middle.y) / middle.y;
    const reach = Math.hypot(dx, dy);
    if (reach > 1) return;
    if (reach > 0.76) {
      const slab = Math.floor(((Math.atan2(dy, dx) + Math.PI) / (Math.PI * 2)) * 16);
      const seam = (((Math.atan2(dy, dx) + Math.PI) / (Math.PI * 2)) * 16) % 1 < 0.1;
      const level = 0.55 - (dx + dy) * 0.18 + (hash(slab, 1, 3) - 0.5) * 0.3;
      canvas.set(x, y, seam ? ink : toneAt(stone, level));
      return;
    }
    if (reach > 0.72) return canvas.set(x, y, ink);
    canvas.set(x, y, liquid(x, y, frame, reach));
  });
  return finish(canvas, ink, { lift: 5, reach: 0.49, height: 5 });
}

export function waterAt(ramp) {
  return (x, y, frame, reach) => {
    const turn = (frame / 6) * Math.PI * 2;
    const ripple = Math.sin(reach * 16 - turn) * 0.5 + Math.sin(x * 0.5 + y * 0.9 + turn) * 0.5;
    return ripple > 0.75 ? ramp[4] : ripple > 0.3 ? ramp[3] : ripple > -0.5 ? ramp[2] : ramp[1];
  };
}
