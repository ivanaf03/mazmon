import {
  ELEMENT_BLOCK,
  ELEMENT_CELLS,
  ELEMENT_COLUMNS,
  ELEMENT_SHEET,
  ELEMENT_TILE,
  ELEMENT_TYPES,
  ERUPTION,
  ERUPTION_COLUMNS,
} from '../../src/game/attacks/art/elementGeometry.js';
import { createCanvas, paste } from '../capsuleArt/pixelCanvas.js';
import { ELEMENT_PAINTERS } from './elementPainters.js';
import { ERUPTION_PAINTERS } from './eruptionPainters.js';
import { paintCell } from './sheets.js';

const REPEATS = ELEMENT_BLOCK / ELEMENT_TILE;

function paintTile(colorAt) {
  const tile = createCanvas(ELEMENT_TILE, ELEMENT_TILE);
  for (let y = 0; y < ELEMENT_TILE; y += 1) {
    for (let x = 0; x < ELEMENT_TILE; x += 1) {
      const { color, alpha } = colorAt(x, y);
      tile.set(x, y, color, alpha);
    }
  }
  return tile;
}

function tileFor(type, column) {
  const { warning, body } = ELEMENT_PAINTERS[type];
  if (column === ELEMENT_CELLS.warning) return paintTile(warning);
  return paintTile((x, y) => body(x, y, column - ELEMENT_CELLS.body));
}

export function drawElements() {
  const sheet = createCanvas(ELEMENT_SHEET.width, ELEMENT_SHEET.height);
  ELEMENT_TYPES.forEach((type, row) => {
    for (let column = 0; column < ELEMENT_COLUMNS; column += 1) {
      const tile = tileFor(type, column);
      for (let copy = 0; copy < REPEATS * REPEATS; copy += 1) {
        paste(sheet, tile, {
          x: column * ELEMENT_BLOCK + (copy % REPEATS) * ELEMENT_TILE,
          y: row * ELEMENT_BLOCK + Math.floor(copy / REPEATS) * ELEMENT_TILE,
        });
      }
    }
  });
  return sheet;
}

export function drawEruptions() {
  const { width, height } = ERUPTION.cell;
  const sheet = createCanvas(width * ERUPTION_COLUMNS, height * ELEMENT_TYPES.length);
  ELEMENT_TYPES.forEach((type, row) => {
    for (let column = 0; column < ERUPTION_COLUMNS; column += 1) {
      const isLoop = column >= ERUPTION.burst;
      const moment = { isLoop, frame: isLoop ? column - ERUPTION.burst : column };
      const cell = paintCell(ERUPTION.cell, ERUPTION_PAINTERS[type](moment));
      paste(sheet, cell, { x: column * width, y: row * height });
    }
  });
  return sheet;
}
