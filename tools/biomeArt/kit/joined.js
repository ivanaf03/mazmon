import { createCanvas } from '../../capsuleArt/pixelCanvas.js';
import { eachPixel } from '../brush.js';

const TILE = 16;
const SHAPES = 16;
const SIDES = { north: 1, east: 2, south: 4, west: 8 };

function topArea(shape, { inset, rise }) {
  const left = shape & SIDES.west ? 0 : inset;
  const right = shape & SIDES.east ? TILE : TILE - inset;
  const top = shape & SIDES.north ? 0 : inset;
  const bottom = shape & SIDES.south ? TILE + rise : TILE - 1;
  return { x: left, y: top, width: right - left, height: bottom - top };
}

function edgeOf(shape, { x, y, width, height }, { px, py }) {
  if (px === x && !(shape & SIDES.west)) return 'side';
  if (px === x + width - 1 && !(shape & SIDES.east)) return 'side';
  if (py === y && !(shape & SIDES.north)) return 'side';
  if (py === y + 1 && !(shape & SIDES.north)) return 'lit';
  if (px === x + 1 && !(shape & SIDES.west)) return 'lit';
  if (py === y + height - 1 && !(shape & SIDES.south)) return 'lip';
  return null;
}

function drawShape(shape, { rise, inset = 1, ink, lit, lip, top, face }) {
  const canvas = createCanvas(TILE, TILE + rise);
  const area = topArea(shape, { inset, rise });
  const edges = { side: ink, lit, lip };
  eachPixel(area, (px, py) => {
    const edge = edgeOf(shape, area, { px, py });
    canvas.set(px, py, edge ? edges[edge] : top(px, py % TILE));
  });
  if (shape & SIDES.south) return canvas;
  eachPixel({ x: area.x, y: TILE - 1, width: area.width, height: rise + 1 }, (px, py, dx, dy) => {
    const isSide = edgeOf(shape, area, { px, py: TILE / 2 }) === 'side';
    canvas.set(px, py, isSide || dy === rise ? ink : face(px, dy));
  });
  return canvas;
}

export function drawJoined(style) {
  return Array.from({ length: SHAPES }, (unused, shape) => drawShape(shape, style));
}
