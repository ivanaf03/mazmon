import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { readPng } from '../packSheet.js';
import { cropImage } from './frameImage.js';

const SOURCE_FOLDER = 'tools/sprites/overworld/source';
const SOURCE_ROWS = ['down', 'left', 'right', 'up'];
export const SOURCE_SIZE = 32;
export const WALK_STEPS = 4;

export function sourcePath(id) {
  return join(SOURCE_FOLDER, `${String(id).padStart(4, '0')}.png`);
}

function rowFrames(sheet, row) {
  return Array.from({ length: WALK_STEPS }, (unused, column) =>
    cropImage(sheet, {
      x: column * SOURCE_SIZE,
      y: row * SOURCE_SIZE,
      width: SOURCE_SIZE,
      height: SOURCE_SIZE,
    }),
  );
}

export function readSourceFrames(id) {
  const sheet = readPng(readFileSync(sourcePath(id)));
  return Object.fromEntries(SOURCE_ROWS.map((name, row) => [name, rowFrames(sheet, row)]));
}
