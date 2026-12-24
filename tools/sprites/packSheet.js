import { PNG } from 'pngjs';
import { encodeIndexedPng } from './indexedPng.js';

const MAX_SHELF_WIDTH = 2048;
const IMAGE_END = Buffer.from('IEND', 'ascii');
const IMAGE_END_LENGTH = IMAGE_END.length + 4;

function placeOnShelves(images) {
  const sorted = [...images].sort(([, first], [, second]) => second.height - first.height);
  const offsets = new Map();
  let shelf = { x: 0, y: 0, height: 0 };
  let width = 0;

  for (const [name, image] of sorted) {
    if (shelf.x > 0 && shelf.x + image.width > MAX_SHELF_WIDTH) {
      shelf = { x: 0, y: shelf.y + shelf.height, height: 0 };
    }
    offsets.set(name, { x: shelf.x, y: shelf.y });
    shelf = { ...shelf, x: shelf.x + image.width, height: Math.max(shelf.height, image.height) };
    width = Math.max(width, shelf.x);
  }

  return { offsets, width, height: shelf.y + shelf.height };
}

export function packSheets(images) {
  const { offsets, width, height } = placeOnShelves(images);
  const sheet = new PNG({ width, height });
  for (const [name, image] of images) {
    const { x, y } = offsets.get(name);
    PNG.bitblt(image, sheet, 0, 0, image.width, image.height, x, y);
  }
  return { buffer: writePng(sheet), offsets, width, height };
}

export function writePng(image) {
  return encodeIndexedPng(image) ?? PNG.sync.write(image);
}

function withoutTrailingBytes(buffer) {
  const end = buffer.lastIndexOf(IMAGE_END);
  return end === -1 ? buffer : buffer.subarray(0, end + IMAGE_END_LENGTH);
}

export function readPng(buffer) {
  return PNG.sync.read(withoutTrailingBytes(buffer));
}
