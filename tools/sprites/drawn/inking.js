import { PNG } from 'pngjs';

const LIMB_DEPTH = 1.1;
const FOLD_DEPTH = 2.2;
const OPAQUE = 255;
const NEIGHBOURS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const FEWEST_EQUALS = 2;

function neighboursOf(surface, index, size) {
  return NEIGHBOURS.map(([dx, dy]) => surface[index + dy * size + dx]).filter(Boolean);
}

function smoothTone(surface, index, size) {
  const pixel = surface[index];
  const alike = neighboursOf(surface, index, size).filter(({ tones }) => tones === pixel.tones);
  const equals = alike.filter(({ tone }) => tone === pixel.tone).length;
  if (equals >= FEWEST_EQUALS || alike.length < FEWEST_EQUALS) return pixel;
  const votes = Object.groupBy(alike, ({ tone }) => tone);
  const [winner] = Object.entries(votes).toSorted(
    ([, first], [, second]) => second.length - first.length,
  );
  return { ...pixel, tone: winner[0] };
}

function isCoveredBy(pixel, other) {
  const gap = other.depth - pixel.depth;
  if (other.limb !== pixel.limb) return gap > LIMB_DEPTH;
  return false;
}

function isFoldedUnder(pixel, other) {
  return other.piece !== pixel.piece && other.depth - pixel.depth > FOLD_DEPTH;
}

function inkAt(surface, index, size) {
  const pixel = surface[index];
  const neighbours = neighboursOf(surface, index, size);
  if (!pixel) return neighbours[0]?.tones.outline ?? null;
  if (neighbours.some((other) => isCoveredBy(pixel, other))) return pixel.tones.ink;
  if (neighbours.some((other) => isFoldedUnder(pixel, other))) return pixel.tones.dark;
  return pixel.tones[pixel.tone];
}

export function inkSurface(surface, size) {
  const smooth = Array.from(surface, (pixel, index) =>
    pixel ? smoothTone(surface, index, size) : undefined,
  );
  const image = new PNG({ width: size, height: size });
  for (let row = 1; row < size - 1; row += 1) {
    for (let column = 1; column < size - 1; column += 1) {
      const index = row * size + column;
      const ink = inkAt(smooth, index, size);
      if (ink) image.data.set([...ink, OPAQUE], index * 4);
    }
  }
  return image;
}
