import { PNG } from 'pngjs';

const PIXEL_BYTES = 4;
const ALPHA = 3;
const OPAQUE = 255;

function indexOf(image, x, y) {
  return (y * image.width + x) * PIXEL_BYTES;
}

export function cutFrame(sheet, { left, top, width, height }, margin) {
  const frame = new PNG({ width: width + margin * 2, height: height + margin * 2 });
  PNG.bitblt(sheet, frame, left, top, width, height, margin, margin);
  return frame;
}

export function isInside(frame, { x, y }) {
  return x >= 0 && y >= 0 && x < frame.width && y < frame.height;
}

export function colorAt(frame, { x, y }) {
  const index = indexOf(frame, x, y);
  if (frame.data[index + ALPHA] === 0) return null;
  return frame.data.toString('hex', index, index + ALPHA);
}

export function paint(frame, { x, y }, color) {
  const index = indexOf(frame, x, y);
  frame.data.set([...Buffer.from(color, 'hex'), OPAQUE], index);
}

export function erase(frame, { x, y }) {
  frame.data.fill(0, indexOf(frame, x, y), indexOf(frame, x, y) + PIXEL_BYTES);
}

export function pixelsOf(frame) {
  return Array.from({ length: frame.width * frame.height }, (unused, index) => ({
    x: index % frame.width,
    y: Math.floor(index / frame.width),
  }));
}
