import {
  MOTIF_CELL,
  MOTIF_COLUMNS,
  MOTIF_FRAMES,
  MOTIF_TYPES,
} from '../../src/game/attacks/art/motifGeometry.js';
import { SHOT_SHEET, frameCountOf } from '../../src/game/attacks/art/shotGeometry.js';
import { SLASH } from '../../src/game/attacks/art/slashGeometry.js';
import { TURNS, TURN_STEP } from '../../src/game/attacks/art/turns.js';
import { ATTACK_ART } from '../../src/game/ui/theme.js';
import { createCanvas, outline, paste } from '../capsuleArt/pixelCanvas.js';
import { MOTIF_PAINTERS } from './motifPainters.js';
import { rotated } from './shapes.js';
import { SHOT_PAINTERS } from './shotPainters.js';
import { paintSlash } from './slashPainter.js';

const PIXEL_CENTER = 0.5;

export function paintCell({ width, height }, colorAt) {
  const canvas = createCanvas(width, height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const color = colorAt(x + PIXEL_CENTER, y + PIXEL_CENTER);
      if (color !== null) canvas.set(x, y, color);
    }
  }
  return outline(canvas, ATTACK_ART.outline);
}

function turnedCell(size, turn, colorAt) {
  const center = size / 2;
  return paintCell({ width: size, height: size }, (x, y) =>
    colorAt(...rotated(x - center, y - center, turn * TURN_STEP)),
  );
}

export function drawShots() {
  const sheet = createCanvas(SHOT_SHEET.width, SHOT_SHEET.height);
  SHOT_SHEET.cells.forEach(({ type, radius, turn, frame, width, x, y }) => {
    const shot = { size: radius, frame, frames: frameCountOf(type) };
    const paint = (px, py) => SHOT_PAINTERS[type](px, py, shot);
    paste(sheet, turnedCell(width, turn, paint), { x, y });
  });
  return sheet;
}

export function drawMotifs() {
  const { width, height } = MOTIF_CELL;
  const sheet = createCanvas(width * MOTIF_COLUMNS, height * MOTIF_TYPES.length);
  MOTIF_TYPES.forEach((type, row) => {
    for (let column = 0; column < MOTIF_COLUMNS; column += 1) {
      const isLoop = column >= MOTIF_FRAMES.burst;
      const moment = { isLoop, frame: isLoop ? column - MOTIF_FRAMES.burst : column };
      const cell = paintCell(MOTIF_CELL, MOTIF_PAINTERS[type](moment));
      paste(sheet, cell, { x: column * width, y: row * height });
    }
  });
  return sheet;
}

export function drawSlash() {
  const sheet = createCanvas(SLASH.cell * SLASH.frames, SLASH.cell * TURNS);
  for (let turn = 0; turn < TURNS; turn += 1) {
    for (let frame = 0; frame < SLASH.frames; frame += 1) {
      const cell = turnedCell(SLASH.cell, turn, (x, y) => paintSlash(x, y, frame));
      paste(sheet, cell, { x: frame * SLASH.cell, y: turn * SLASH.cell });
    }
  }
  return sheet;
}
