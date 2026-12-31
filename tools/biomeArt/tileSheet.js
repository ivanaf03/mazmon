import { createCanvas, paste } from '../capsuleArt/pixelCanvas.js';

const COLUMNS = 8;
const TILE = 16;
const BLOCK_TILES = 4;
const BLOCK_CELLS = BLOCK_TILES * BLOCK_TILES;

function slotOf(piece) {
  return { x: (piece % COLUMNS) * TILE, y: Math.floor(piece / COLUMNS) * TILE };
}

function cellOf(canvas, column, row) {
  const cell = createCanvas(TILE, TILE);
  paste(cell, canvas, { x: -column * TILE, y: -row * TILE });
  return cell;
}

export function cropTile(canvas, column = 0, row = 0) {
  return cellOf(canvas, column, row);
}

export function composeTiles({ pieces, blocks, count }) {
  const sheet = createCanvas(COLUMNS * TILE, Math.ceil(count / COLUMNS) * TILE);
  Object.entries(pieces).forEach(([piece, canvas]) => paste(sheet, canvas, slotOf(Number(piece))));
  Object.entries(blocks).forEach(([first, canvas]) => {
    for (let cell = 0; cell < BLOCK_CELLS; cell += 1) {
      const tile = cellOf(canvas, cell % BLOCK_TILES, Math.floor(cell / BLOCK_TILES));
      paste(sheet, tile, slotOf(Number(first) + cell));
    }
  });
  return sheet;
}
