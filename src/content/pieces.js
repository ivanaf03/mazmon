import { z } from 'zod';
import { roomLayout } from './roomLayout.js';
import { SEPARATOR, filesIn, validate } from './readFiles.js';

const PIECES_FOLDER = 'pieces/';
const JSON_EXTENSION = '.json';
const MIRRORS = ['horizontal', 'vertical', 'both'];
const VARIANT_SUFFIXES = { horizontal: 'h', vertical: 'v', both: 'hv' };

const knownCells = new Set([roomLayout.emptyCell, ...Object.keys(roomLayout.pieceLegend)]);

function hasAllowedSize(rows) {
  const width = rows[0].length;
  return roomLayout.slots.sizes.some((size) => size.width === width && size.height === rows.length);
}

const pieceSchema = z.strictObject({
  tag: z.enum(roomLayout.pieceTags),
  rows: z
    .array(z.string())
    .min(1)
    .refine((rows) => rows.every((row) => row.length === rows[0].length), 'Rows must match')
    .refine(hasAllowedSize, 'Size must be one of the slot sizes')
    .refine(
      (rows) => rows.every((row) => [...row].every((cell) => knownCells.has(cell))),
      'Unknown cell character',
    ),
  mirrors: z.array(z.enum(MIRRORS)).default([]),
});

function swapCells(row, swaps) {
  return [...row].map((cell) => swaps[cell] ?? cell).join('');
}

function mirrorRows(rows, mirror) {
  const { horizontal, vertical } = roomLayout.mirrorSwaps;
  const flipRow = (row) => swapCells([...row].reverse().join(''), horizontal);
  const flipRows = (list) => [...list].reverse().map((row) => swapCells(row, vertical));
  if (mirror === 'horizontal') return rows.map(flipRow);
  if (mirror === 'vertical') return flipRows(rows);
  return flipRows(rows.map(flipRow));
}

function cellAt(rows, x, y) {
  return rows[y]?.[x];
}

function hasWholeTrees(rows) {
  const { topLeft, topRight, bottomLeft, bottomRight } = roomLayout.treeParts;
  return rows.every((row, y) =>
    [...row].every(
      (cell, x) =>
        cell !== topLeft ||
        (cellAt(rows, x + 1, y) === topRight &&
          cellAt(rows, x, y + 1) === bottomLeft &&
          cellAt(rows, x + 1, y + 1) === bottomRight),
    ),
  );
}

function hasMatchingTreeParts(rows) {
  const cells = rows.join('');
  const counts = Object.values(roomLayout.treeParts).map((part) => cells.split(part).length - 1);
  return counts.every((count) => count === counts[0]);
}

function pieceFrom(id, tag, rows) {
  const flips = Object.fromEntries(MIRRORS.map((mirror) => [mirror, mirrorRows(rows, mirror)]));
  return { id, tag, rows, flips, width: rows[0].length, height: rows.length };
}

function variantsOf(id, piece) {
  const base = pieceFrom(id, piece.tag, piece.rows);
  const seen = new Set([piece.rows.join()]);
  const variants = [base];
  for (const mirror of piece.mirrors) {
    const rows = mirrorRows(piece.rows, mirror);
    if (seen.has(rows.join())) continue;
    seen.add(rows.join());
    variants.push(pieceFrom(`${id}-${VARIANT_SUFFIXES[mirror]}`, piece.tag, rows));
  }
  return variants;
}

function pieceIdOf(location) {
  return location.slice(PIECES_FOLDER.length, -JSON_EXTENSION.length);
}

export function readPieces(files, errors) {
  const pieces = filesIn(files, PIECES_FOLDER).flatMap(([location, data]) => {
    const piece = validate(pieceSchema, data, location, errors);
    if (!piece) return [];
    if (!hasWholeTrees(piece.rows) || !hasMatchingTreeParts(piece.rows)) {
      errors.push(`${location}${SEPARATOR}rows: Trees need all four parts in a 2 x 2 block`);
      return [];
    }
    return variantsOf(pieceIdOf(location), piece);
  });
  if (pieces.length === 0) errors.push(`${PIECES_FOLDER}: No pieces`);
  return pieces;
}
