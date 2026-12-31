import { ELEMENT_TILE as SIZE } from '../../../src/game/attacks/art/elementGeometry.js';
import { softNoise } from '../../biomeArt/brush.js';
import { wrap } from '../shapes.js';
import { FULL_TURN, TINT, cellAt, dab, gridSpot, rampOf, slideOf, turnOf } from './texture.js';

const water = rampOf('water');
const grass = rampOf('grass');
const ice = rampOf('ice');
const bug = rampOf('bug');
const poison = rampOf('poison');
const VINES = 3;

function ripples(x, y) {
  const { gap } = cellAt(x, y, { cells: 3, seed: 401 });
  if (gap < 1.5) return dab(water.light);
  return gap < 3 ? dab(water.mid, 210) : dab(water.shade, TINT);
}

function caustics(x, y, frame) {
  const turn = turnOf(frame);
  const { gap, heat } = cellAt(x, y, { cells: 3, seed: 401, turn, wobble: 3 });
  const depth = softNoise(x, y, { cell: 16, period: SIZE, seed: 402 });
  if (gap < 1.4) return dab(water.glint);
  if (gap < 2.8) return dab(water.light);
  if (gap < 4.6) return dab(water.mid);
  if (heat > 0.6 && gap > 13) return dab(water.mid);
  return dab(depth > 0.55 ? water.shade : water.dark, 250);
}

function vineAt(along, across, { sway, seed }) {
  const lane = SIZE / VINES;
  for (let index = 0; index < VINES; index += 1) {
    const bend = Math.sin((FULL_TURN * along) / SIZE + index * 2.1 + seed + sway) * 5;
    const side = wrap(across - lane * (index + 0.5) - bend + SIZE / 2, SIZE) - SIZE / 2;
    const thorn = wrap(along + index * 7, 16);
    const isThorn = thorn < 3 && Math.abs(side) < 5.5 - thorn && Math.abs(side) >= 2.4;
    if (Math.abs(side) < 2.6 || isThorn) return { side, isThorn };
  }
  return null;
}

function vineTone({ side, isThorn }) {
  if (isThorn) return grass.light;
  if (side < -1.2) return grass.light;
  return side > 1.2 ? grass.shade : grass.mid;
}

function brambles(x, y, frame) {
  const sway = Math.sin(turnOf(frame)) * 0.5;
  const isOver = (Math.floor(x / 21.4) + Math.floor(y / 21.4)) % 2 === 0;
  const flat = vineAt(x, y, { sway, seed: 0.4 });
  const tall = vineAt(y, x, { sway: -sway, seed: 1.7 });
  const top = isOver ? (flat ?? tall) : (tall ?? flat);
  if (top) return dab(vineTone(top));
  const moss = softNoise(x, y, { cell: 8, period: SIZE, seed: 411 });
  if (moss > 0.72) return dab(grass.dark, 245);
  return dab(moss > 0.4 ? grass.shade : grass.deep, 235);
}

function sprouts(x, y) {
  const root = vineAt(x, y, { sway: 0, seed: 0.4 });
  if (root && !root.isThorn && Math.abs(root.side) < 1.4) return dab(grass.mid);
  const { x: dx, y: dy, heat } = gridSpot(x, y, { cells: 4, seed: 412, scatter: 6 });
  if (heat > 0.5 && dy < 2 && dy > -4 && Math.abs(Math.abs(dx) + dy * 0.8) < 1) {
    return dab(grass.light);
  }
  return dab(grass.shade, TINT);
}

function frost(x, y) {
  const { gap, heat } = cellAt(x, y, { cells: 3, seed: 421 });
  if (gap < 1.2) return dab(ice.glint);
  if (gap < 2.4) return dab(ice.mid, 220);
  return dab(heat > 0.5 ? ice.dark : ice.shade, TINT);
}

function glacier(x, y, frame) {
  const { gap, dx, dy, heat } = cellAt(x, y, { cells: 3, seed: 421 });
  const shine = wrap(x + y - slideOf(frame), SIZE);
  if (gap < 1.2) return dab(ice.glint);
  if (shine < 5) return dab(ice.glint);
  const facet = Math.floor(((Math.atan2(dy, dx) + Math.PI) / FULL_TURN) * 5 + heat * 5) % 5;
  const tones = [ice.light, ice.mid, ice.dark, ice.mid, ice.shade];
  if (gap < 2.6) return dab(ice.light);
  return dab(tones[facet], 250);
}

function silk(x, y) {
  const { gap, distance } = cellAt(x, y, { cells: 4, seed: 431, regular: true });
  if (gap < 1.8) return dab(bug.light);
  return dab(distance < 2 ? bug.mid : bug.shade, distance < 2 ? 220 : TINT);
}

function honeycomb(x, y, frame) {
  const { gap, distance, dx, dy, heat } = cellAt(x, y, { cells: 4, seed: 431, regular: true });
  const pulse = Math.sin(turnOf(frame) + heat * FULL_TURN);
  if (gap < 1.8) return dab(bug.glint);
  if (gap < 3.4) return dab(dx + dy > 0 ? bug.shade : bug.light);
  if (Math.hypot(dx + 1.5, dy + 1.5) < 1.3) return dab(bug.light);
  if (distance < 2.6 + pulse) return dab(pulse > 0 ? bug.deep : bug.shade);
  return dab(dx + dy > 2 ? bug.dark : bug.mid);
}

function puddles(x, y) {
  const level = softNoise(x, y, { cell: 16, period: SIZE, seed: 441 });
  const rim = Math.abs(level - 0.5);
  if (rim < 0.03) return dab(poison.light);
  if (level > 0.5) return dab(poison.mid, 210);
  return dab(poison.shade, TINT);
}

function bubbleTone(x, y, frame) {
  const { x: dx, y: dy, heat } = gridSpot(x, y, { cells: 4, seed: 442, scatter: 6 });
  const age = wrap(heat * 4 + frame, 4);
  const size = 1.4 + age * 1.2;
  const distance = Math.hypot(dx, dy);
  if (heat < 0.35 || distance > size) return null;
  if (age > 3) return distance > size - 1.2 ? poison.light : null;
  if (Math.hypot(dx + size * 0.35, dy + size * 0.35) < size * 0.35) return poison.glint;
  return distance > size - 1.1 ? poison.light : poison.mid;
}

function ooze(x, y, frame) {
  const bubble = bubbleTone(x, y, frame);
  if (bubble) return dab(bubble);
  const sway = Math.sin(turnOf(frame) + (FULL_TURN * y) / SIZE) * 3;
  const level = softNoise(wrap(x + sway, SIZE), y, { cell: 16, period: SIZE, seed: 441 });
  if (Math.abs(level - 0.5) < 0.035) return dab(poison.mid);
  if (level > 0.68) return dab(poison.mid);
  return dab(level > 0.5 ? poison.dark : poison.shade, 250);
}

export const NATURE_GROUNDS = {
  water: { warning: ripples, body: caustics },
  grass: { warning: sprouts, body: brambles },
  ice: { warning: frost, body: glacier },
  bug: { warning: silk, body: honeycomb },
  poison: { warning: puddles, body: ooze },
};
