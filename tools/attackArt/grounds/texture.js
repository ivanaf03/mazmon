import {
  ELEMENT_BODY_FRAMES,
  ELEMENT_TILE as SIZE,
} from '../../../src/game/attacks/art/elementGeometry.js';
import { ATTACK_ART, ELEMENT_ART } from '../../../src/game/ui/theme.js';
import { hash } from '../../biomeArt/brush.js';
import { wrap } from '../shapes.js';

export const FULL_TURN = Math.PI * 2;
export const OPAQUE = 255;
export const TINT = 120;

export function rampOf(type) {
  const { deep, shade, glint } = ELEMENT_ART[type];
  const { dark, mid, light } = ATTACK_ART[type];
  return { deep, shade, dark, mid, light, glint };
}

export function dab(color, alpha = OPAQUE) {
  return { color, alpha };
}

export function turnOf(frame) {
  return (FULL_TURN * frame) / ELEMENT_BODY_FRAMES;
}

export function slideOf(frame, distance = SIZE) {
  return (distance * frame) / ELEMENT_BODY_FRAMES;
}

function seedOf(column, row, { cells, seed, turn, wobble, regular }) {
  const x = wrap(column, cells);
  const y = wrap(row, cells);
  const side = SIZE / cells;
  if (regular)
    return { x: (column + (y % 2) * 0.5 + 0.25) * side, y: (row + 0.5) * side, x0: x, y0: y };
  const spin = turn + hash(x, y, seed) * FULL_TURN;
  return {
    x: (column + 0.1 + hash(x, y, seed + 1) * 0.8) * side + Math.cos(spin) * wobble,
    y: (row + 0.1 + hash(x, y, seed + 2) * 0.8) * side + Math.sin(spin) * wobble,
    x0: x,
    y0: y,
  };
}

export function cellAt(px, py, { cells, seed, turn = 0, wobble = 0, regular = false }) {
  const settings = { cells, seed, turn, wobble, regular };
  const side = SIZE / cells;
  const column = Math.floor(px / side);
  const row = Math.floor(py / side);
  let nearest = { distance: Infinity };
  let second = Infinity;
  for (let step = 0; step < 25; step += 1) {
    const point = seedOf(column + (step % 5) - 2, row + Math.floor(step / 5) - 2, settings);
    const distance = Math.hypot(px - point.x, py - point.y);
    if (distance < nearest.distance) {
      second = nearest.distance;
      nearest = { distance, dx: px - point.x, dy: py - point.y, x0: point.x0, y0: point.y0 };
    } else second = Math.min(second, distance);
  }
  const heat = hash(nearest.x0, nearest.y0, seed + 3);
  return { ...nearest, gap: second - nearest.distance, heat };
}

export function gridSpot(px, py, { cells, seed, scatter = 0 }) {
  const side = SIZE / cells;
  const column = Math.floor(px / side);
  const row = Math.floor(py / side);
  const roll = (channel) => (hash(column, row, seed + channel) - 0.5) * scatter;
  return {
    x: px - (column + 0.5) * side - roll(0),
    y: py - (row + 0.5) * side - roll(1),
    heat: hash(column, row, seed + 2),
  };
}
