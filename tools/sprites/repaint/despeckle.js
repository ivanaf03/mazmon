import { colorAt, isInside, paint, pixelsOf } from './frame.js';

const OUTLINE = '000000';
const SIDES = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

function sideColors(frame, { x, y }) {
  return SIDES.map((side) => ({ x: x + side.x, y: y + side.y }))
    .filter((pixel) => isInside(frame, pixel))
    .map((pixel) => colorAt(frame, pixel));
}

function mostCommon(colors) {
  const timesOf = (color) => colors.filter((other) => other === color).length;
  return colors.reduce((best, color) => (timesOf(color) > timesOf(best) ? color : best));
}

export function despeckle(frame, keptColors) {
  const kept = [OUTLINE, ...keptColors];
  const repairs = pixelsOf(frame).flatMap((pixel) => {
    const color = colorAt(frame, pixel);
    if (!color || kept.includes(color)) return [];
    const around = sideColors(frame, pixel);
    const candidates = around.filter((other) => other && !kept.includes(other));
    if (around.includes(color) || candidates.length === 0) return [];
    return [{ pixel, color: mostCommon(candidates) }];
  });
  repairs.forEach(({ pixel, color }) => paint(frame, pixel, color));
}
