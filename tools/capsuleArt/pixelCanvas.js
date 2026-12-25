import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { PNG } from 'pngjs';

const OPAQUE = 255;
const CHANNELS = 4;
const BYTE = 0xff;
const RED_SHIFT = 16;
const GREEN_SHIFT = 8;
const NEIGHBORS = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

function toRgba(color, alpha) {
  return [(color >> RED_SHIFT) & BYTE, (color >> GREEN_SHIFT) & BYTE, color & BYTE, alpha];
}

export function createCanvas(width, height) {
  const pixels = new Uint8Array(width * height * CHANNELS);
  const inside = (x, y) => x >= 0 && y >= 0 && x < width && y < height;
  const offset = (x, y) => (y * width + x) * CHANNELS;

  function set(x, y, color, alpha = OPAQUE) {
    const px = Math.round(x);
    const py = Math.round(y);
    if (!inside(px, py)) return;
    pixels.set(toRgba(color, alpha), offset(px, py));
  }

  function alphaAt(x, y) {
    return inside(x, y) ? pixels[offset(x, y) + CHANNELS - 1] : 0;
  }

  function clear(x, y) {
    if (inside(x, y)) pixels.fill(0, offset(x, y), offset(x, y) + CHANNELS);
  }

  return { width, height, pixels, set, alphaAt, clear, offset };
}

export function fillRect(canvas, { x, y, width, height }, color, alpha) {
  for (let row = y; row < y + height; row += 1) {
    for (let column = x; column < x + width; column += 1) canvas.set(column, row, color, alpha);
  }
}

export function shadeRect(canvas, area, tones) {
  const { x, y, width, height } = area;
  fillRect(canvas, area, tones.mid);
  fillRect(canvas, { x, y, width, height: 1 }, tones.light);
  fillRect(canvas, { x, y, width: 1, height }, tones.light);
  fillRect(canvas, { x, y: y + height - 1, width, height: 1 }, tones.dark);
  fillRect(canvas, { x: x + width - 1, y, width: 1, height }, tones.dark);
}

const EDGE_ROUNDING = 0.5;

function insideEllipse(dx, dy, radiusX, radiusY) {
  const rx = radiusX + EDGE_ROUNDING;
  const ry = radiusY + EDGE_ROUNDING;
  return (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) <= 1;
}

export function fillEllipse(canvas, { x, y, radiusX, radiusY = radiusX }, paint) {
  for (let dy = -radiusY; dy <= radiusY; dy += 1) {
    for (let dx = -radiusX; dx <= radiusX; dx += 1) {
      if (insideEllipse(dx, dy, radiusX, radiusY))
        paint(x + dx, y + dy, dx / Math.max(radiusX, 1), dy / Math.max(radiusY, 1));
    }
  }
}

export function litTone(tones, nx, ny) {
  const facing = nx + ny;
  if (facing < -0.7) return tones.light;
  if (facing > 0.7) return tones.dark;
  return tones.mid;
}

export function shadeEllipse(canvas, shape, tones) {
  fillEllipse(canvas, shape, (x, y, nx, ny) => canvas.set(x, y, litTone(tones, nx, ny)));
}

export function line(canvas, from, to, color, alpha) {
  const steps = Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y), 1);
  for (let step = 0; step <= steps; step += 1) {
    const progress = step / steps;
    canvas.set(
      from.x + (to.x - from.x) * progress,
      from.y + (to.y - from.y) * progress,
      color,
      alpha,
    );
  }
}

export function outline(canvas, color) {
  const edges = [];
  for (let y = 0; y < canvas.height; y += 1) {
    for (let x = 0; x < canvas.width; x += 1) {
      if (canvas.alphaAt(x, y) > 0) continue;
      if (NEIGHBORS.some(([dx, dy]) => canvas.alphaAt(x + dx, y + dy) === OPAQUE))
        edges.push([x, y]);
    }
  }
  edges.forEach(([x, y]) => canvas.set(x, y, color));
  return canvas;
}

export function paste(target, source, { x = 0, y = 0 } = {}) {
  for (let row = 0; row < source.height; row += 1) {
    for (let column = 0; column < source.width; column += 1) {
      const alpha = source.alphaAt(column, row);
      if (alpha === 0) continue;
      const start = source.offset(column, row);
      const [red, green, blue] = source.pixels.subarray(start, start + CHANNELS);
      target.set(x + column, y + row, (red << RED_SHIFT) | (green << GREEN_SHIFT) | blue, alpha);
    }
  }
}

export function writeCanvas(path, canvas) {
  const png = new PNG({ width: canvas.width, height: canvas.height });
  png.data.set(canvas.pixels);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, PNG.sync.write(png));
  console.log(`${path}: ${canvas.width} x ${canvas.height}`);
}
