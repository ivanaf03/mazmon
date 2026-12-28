import { readPng } from './packSheet.js';

const PIXEL_BYTES = 4;
const ALPHA = 3;

function isRowDrawn(sheet, { x, y, frameWidth }, row) {
  const start = ((y + row) * sheet.width + x) * PIXEL_BYTES;
  for (let column = 0; column < frameWidth; column += 1) {
    if (sheet.data[start + column * PIXEL_BYTES + ALPHA] > 0) return true;
  }
  return false;
}

export function headOffsetOf(sheetBuffer, { idle }) {
  const sheet = readPng(sheetBuffer);
  let top = 0;
  while (top < idle.frameHeight && !isRowDrawn(sheet, idle, top)) top += 1;
  return idle.frameHeight / 2 - top;
}
