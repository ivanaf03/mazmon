import { PNG } from 'pngjs';

const PIXEL_BYTES = 4;
const ALPHA = 3;

export function blankImage(width, height) {
  return new PNG({ width, height });
}

export function cropImage(source, { x, y, width, height }) {
  const image = blankImage(width, height);
  PNG.bitblt(source, image, x, y, width, height, 0, 0);
  return image;
}

function pixelIndex(image, x, y) {
  return (y * image.width + x) * PIXEL_BYTES;
}

function isInside(image, x, y) {
  return x >= 0 && y >= 0 && x < image.width && y < image.height;
}

export function isOpaqueAt(image, x, y) {
  return isInside(image, x, y) && image.data[pixelIndex(image, x, y) + ALPHA] > 0;
}

export function copyPixel(source, target, { from, to }) {
  if (!isOpaqueAt(source, from.x, from.y) || !isInside(target, to.x, to.y)) return;
  const start = pixelIndex(source, from.x, from.y);
  source.data.copy(target.data, pixelIndex(target, to.x, to.y), start, start + PIXEL_BYTES);
}

export function clearPixel(image, x, y) {
  if (!isInside(image, x, y)) return;
  image.data.fill(0, pixelIndex(image, x, y), pixelIndex(image, x, y) + PIXEL_BYTES);
}

export function stampImage(source, target, offset) {
  for (let y = 0; y < source.height; y += 1) {
    for (let x = 0; x < source.width; x += 1) {
      copyPixel(source, target, { from: { x, y }, to: { x: x + offset.x, y: y + offset.y } });
    }
  }
}

export function mirrorImage(source) {
  const image = blankImage(source.width, source.height);
  for (let y = 0; y < source.height; y += 1) {
    for (let x = 0; x < source.width; x += 1) {
      copyPixel(source, image, { from: { x, y }, to: { x: source.width - 1 - x, y } });
    }
  }
  return image;
}

export function copyImage(source) {
  return cropImage(source, { x: 0, y: 0, width: source.width, height: source.height });
}
