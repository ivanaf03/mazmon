import { blankImage, clearPixel } from './frameImage.js';

const PIXEL_BYTES = 4;
const KEEP = '.';
const ERASE = '_';
const OPAQUE = 255;
const HEX_CHANNELS = [1, 3, 5];
const HEX_BASE = 16;

function colorOf(hex) {
  return HEX_CHANNELS.map((start) => Number.parseInt(hex.slice(start, start + 2), HEX_BASE));
}

function paintPixel(image, { x, y }, color) {
  if (x < 0 || y < 0 || x >= image.width || y >= image.height) return;
  const start = (y * image.width + x) * PIXEL_BYTES;
  image.data.set([...color, OPAQUE], start);
}

function colorFor(character, palette, where) {
  const hex = palette[character];
  if (!hex) throw new Error(`${where}: character "${character}" is not in the palette`);
  return colorOf(hex);
}

export function paintGrid(image, { rows, x = 0, y = 0 }, { palette, where }) {
  rows.forEach((row, rowIndex) => {
    [...row].forEach((character, column) => {
      const at = { x: x + column, y: y + rowIndex };
      if (character === KEEP) return;
      if (character === ERASE) clearPixel(image, at.x, at.y);
      else paintPixel(image, at, colorFor(character, palette, where));
    });
  });
  return image;
}

export function gridToImage(rows, { palette, size, where }) {
  return paintGrid(blankImage(size, size), { rows, y: size - rows.length }, { palette, where });
}

export function mirrorRows(rows) {
  return rows.map((row) => [...row].reverse().join(''));
}
