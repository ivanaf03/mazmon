import { colorAt, isInside, paint, pixelsOf } from './frame.js';

const OUTLINE = '000000';

function isEdge(frame, pixel) {
  if (!isInside(frame, pixel)) return true;
  const color = colorAt(frame, pixel);
  return !color || color === OUTLINE;
}

function toneOf(frame, { x, y }, { light, dark }) {
  const isTop = isEdge(frame, { x, y: y - 1 });
  const isBottom = isEdge(frame, { x, y: y + 1 });
  if (isTop && isBottom) return null;
  return isBottom ? dark : isTop && light;
}

export function addVolume(frame, tones) {
  const changes = pixelsOf(frame).flatMap((pixel) => {
    const tone = tones[colorAt(frame, pixel)];
    const color = tone && toneOf(frame, pixel, tone);
    return color ? [{ pixel, color }] : [];
  });
  changes.forEach(({ pixel, color }) => paint(frame, pixel, color));
}
