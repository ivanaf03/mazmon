import {
  ELEMENT_BODY_FRAMES,
  ELEMENT_TILE as SIZE,
} from '../../src/game/attacks/art/elementGeometry.js';
import { ATTACK_ART as ART, ELEMENT_ART } from '../../src/game/ui/theme.js';
import { hash, softNoise, toneAt } from '../biomeArt/brush.js';
import { MATTER_GROUNDS } from './grounds/matter.js';
import { NATURE_GROUNDS } from './grounds/nature.js';
import { SPIRIT_GROUNDS } from './grounds/spirit.js';

const FULL_TURN = Math.PI * 2;
const CELLS = 3;
const CELL = SIZE / CELLS;
const { fire, flying } = ELEMENT_ART;

function wrap(value) {
  return ((value % CELLS) + CELLS) % CELLS;
}

function seedPoint(column, row, turn) {
  const x = wrap(column);
  const y = wrap(row);
  const spin = turn + hash(x, y, 301) * FULL_TURN;
  return {
    x: (column + 0.1 + hash(x, y, 302) * 0.8) * CELL + Math.cos(spin) * 1.6,
    y: (row + 0.1 + hash(x, y, 303) * 0.8) * CELL + Math.sin(spin) * 1.6,
    heat: hash(x, y, 304),
  };
}

function crustAt(px, py, turn) {
  const column = Math.floor(px / CELL);
  const row = Math.floor(py / CELL);
  let nearest = { distance: Infinity };
  let second = Infinity;
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      const point = seedPoint(column + dx, row + dy, turn);
      const distance = Math.hypot(px - point.x, py - point.y);
      if (distance < nearest.distance) {
        second = nearest.distance;
        nearest = { distance, heat: point.heat };
      } else if (distance < second) second = distance;
    }
  }
  return { gap: second - nearest.distance, heat: nearest.heat };
}

function scorchedGround(x, y) {
  const ragged = softNoise(x, y, { cell: 4, period: SIZE, seed: 306 }) * 2.6;
  const gap = crustAt(x, y, 0).gap + ragged;
  if (gap < 1.7) return { color: ART.fire.light, alpha: 255 };
  if (gap < 2.8) return { color: ART.fire.mid, alpha: 235 };
  if (gap < 4) return { color: ART.fire.dark, alpha: 170 };
  return { color: fire.crust[0], alpha: 130 };
}

function moltenLava(x, y, frame) {
  const turn = (FULL_TURN * frame) / ELEMENT_BODY_FRAMES;
  const { gap, heat } = crustAt(x, y, turn);
  const flow = softNoise(x, y, { cell: 8, period: SIZE, seed: 305 }) * 5;
  const pulse = Math.sin(turn + heat * FULL_TURN);
  const melt = gap - flow - pulse * 0.8 - (heat > 0.7 ? 7 : 0);
  const ripple = Math.sin(melt * 1.3 + turn);
  if (melt < -3) return { color: ripple > 0.55 ? ART.fire.light : ART.fire.mid, alpha: 255 };
  if (melt < 0) return { color: ripple > 0 ? ART.fire.light : ART.fire.mid, alpha: 255 };
  if (melt < 2) return { color: ART.fire.mid, alpha: 255 };
  if (melt < 3.6) return { color: ART.fire.dark, alpha: 255 };
  return { color: toneAt(fire.crust, melt > 6 ? 0.2 : 0.8 - heat * 0.5), alpha: 250 };
}

function windLevel(x, y, shift) {
  const px = (x + shift) % SIZE;
  const sway = Math.sin((FULL_TURN * px) / SIZE) * 3;
  const lane = Math.floor((y + sway + SIZE) / 8) % 8;
  const inLane = (y + sway + SIZE) % 8;
  const start = hash(lane, 0, 311) * SIZE;
  const along = (px - start + SIZE) % SIZE;
  const length = 26 + hash(lane, 1, 311) * 26;
  if (along > length) return null;
  const taper = Math.sin((Math.PI * along) / length);
  return { across: Math.abs(inLane - 4) / (0.6 + taper * 2.2), along: along / length };
}

function calmAir(x, y) {
  const streak = windLevel(x, y, 0);
  if (!streak || streak.across > 0.8) return { color: flying.air, alpha: 70 };
  return { color: ART.flying.mid, alpha: 170 };
}

function gale(x, y, frame) {
  const streak = windLevel(x, y, (SIZE * frame) / ELEMENT_BODY_FRAMES);
  if (!streak || streak.across > 1) return { color: flying.air, alpha: 150 };
  if (streak.across < 0.45 && streak.along > 0.3) return { color: ART.flying.light, alpha: 255 };
  return { color: streak.along > 0.5 ? ART.flying.mid : ART.flying.dark, alpha: 235 };
}

export const ELEMENT_PAINTERS = {
  ...NATURE_GROUNDS,
  ...MATTER_GROUNDS,
  ...SPIRIT_GROUNDS,
  fire: { warning: scorchedGround, body: moltenLava },
  flying: { warning: calmAir, body: gale },
};
