import { colorAt, erase, isInside, pixelsOf } from './frame.js';

const STEPS = [-1, 0, 1];
const NEIGHBORS = STEPS.flatMap((x) => STEPS.map((y) => ({ x, y }))).filter(({ x, y }) => x || y);

function growFrom(start, frame, seen) {
  const piece = [start];
  seen.add(start.y * frame.width + start.x);
  for (const pixel of piece) {
    for (const step of NEIGHBORS) {
      const next = { x: pixel.x + step.x, y: pixel.y + step.y };
      const key = next.y * frame.width + next.x;
      if (!isInside(frame, next) || seen.has(key) || !colorAt(frame, next)) continue;
      seen.add(key);
      piece.push(next);
    }
  }
  return piece;
}

function piecesOf(frame) {
  const seen = new Set();
  return pixelsOf(frame)
    .filter((pixel) => colorAt(frame, pixel))
    .map((pixel) => (seen.has(pixel.y * frame.width + pixel.x) ? [] : growFrom(pixel, frame, seen)))
    .filter((piece) => piece.length > 0)
    .sort((first, second) => second.length - first.length);
}

export function bodyPixels(frame) {
  const [body = []] = piecesOf(frame);
  return new Set(body.map(({ x, y }) => y * frame.width + x));
}

export function dropFragments(frame, originalBody) {
  piecesOf(frame)
    .slice(1)
    .filter((piece) => piece.some(({ x, y }) => originalBody.has(y * frame.width + x)))
    .forEach((piece) => piece.forEach((pixel) => erase(frame, pixel)));
}
