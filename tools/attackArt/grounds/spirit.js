import { ELEMENT_TILE as SIZE } from '../../../src/game/attacks/art/elementGeometry.js';
import { ELEMENT_ART } from '../../../src/game/ui/theme.js';
import { softNoise } from '../../biomeArt/brush.js';
import { rotated, wrap } from '../shapes.js';
import { FULL_TURN, TINT, dab, gridSpot, rampOf, slideOf, turnOf } from './texture.js';

const psychic = rampOf('psychic');
const ghost = rampOf('ghost');
const dragon = rampOf('dragon');
const dark = { ...rampOf('dark'), blood: ELEMENT_ART.dark.blood };
const fairy = rampOf('fairy');
const HALF = SIZE / 2;
const SCALE = { width: 16, height: 8 };
const CLAWS = [-5, 0, 5];

function torusReach(x, y, center) {
  const dx = wrap(x - center.x + HALF, SIZE) - HALF;
  const dy = wrap(y - center.y + HALF, SIZE) - HALF;
  return Math.hypot(dx, dy);
}

function mindRing(x, y, turn) {
  const near = torusReach(x, y, { x: 16, y: 16 });
  const far = torusReach(x, y, { x: 48, y: 48 });
  return Math.sin(Math.min(near, far) * 0.78 - turn);
}

function halos(x, y) {
  const level = mindRing(x, y, 0);
  if (level > 0.82) return dab(psychic.light);
  return level > 0.45 ? dab(psychic.mid, 210) : dab(psychic.shade, TINT);
}

function trance(x, y, frame) {
  const level = mindRing(x, y, turnOf(frame));
  const swirl = softNoise(x, y, { cell: 16, period: SIZE, seed: 501 });
  if (level > 0.86) return dab(psychic.glint);
  if (level > 0.45) return dab(psychic.light);
  if (level > -0.2) return dab(psychic.mid);
  return dab(level > -0.75 || swirl > 0.6 ? psychic.dark : psychic.shade, 250);
}

function smokeAt(x, y, turn) {
  const lift = Math.sin((FULL_TURN * x) / SIZE + turn) * 5;
  const drift = Math.sin((FULL_TURN * y) / SIZE - turn) * 5;
  const at = (cell, seed) =>
    softNoise(wrap(x + drift, SIZE), wrap(y + lift, SIZE), { cell, period: SIZE, seed });
  return at(16, 511) * 0.65 + at(8, 512) * 0.35;
}

function eyeTone(x, y, frame) {
  const { x: dx, y: dy, heat } = gridSpot(x, y, { cells: 2, seed: 513, scatter: 12 });
  const side = Math.abs(dx) - 5;
  if (Math.floor(heat * 4) === frame) {
    return Math.abs(side) < 3 && Math.abs(dy) < 0.8 ? ghost.light : null;
  }
  if ((side / 3.4) ** 2 + (dy / 3) ** 2 > 1 || dy < -1 - side * 0.5) return null;
  return Math.hypot(side + 0.6, dy - 0.5) < 1.2 ? ghost.deep : ghost.glint;
}

function haze(x, y) {
  const level = smokeAt(x, y, 0);
  if (Math.abs(level - 0.5) < 0.025) return dab(ghost.light);
  return level > 0.5 ? dab(ghost.mid, 190) : dab(ghost.deep, TINT + 20);
}

function haunt(x, y, frame) {
  const eye = eyeTone(x, y, frame);
  if (eye) return dab(eye);
  const level = smokeAt(x, y, turnOf(frame));
  if (Math.abs(level - 0.6) < 0.025) return dab(ghost.light);
  if (level > 0.6) return dab(ghost.mid);
  if (level > 0.45) return dab(ghost.dark);
  return dab(level > 0.32 ? ghost.shade : ghost.deep, 245);
}

function scaleAt(x, y) {
  const { width, height } = SCALE;
  for (let up = 2; up >= 0; up -= 1) {
    const row = Math.floor(y / height) - up + 1;
    const dx = wrap(x + (wrap(row, 2) * width) / 2, width) - width / 2;
    const dy = y - row * height;
    const reach = Math.hypot(dx, dy) / (width * 0.62);
    if (dy >= 0 && reach <= 1) return { reach, dx, row };
  }
  return { reach: 1, dx: 0, row: 0 };
}

function scaleRims(x, y) {
  const { reach } = scaleAt(x, y);
  if (reach > 0.84) return dab(dragon.light);
  return reach > 0.68 ? dab(dragon.mid, 210) : dab(dragon.shade, TINT);
}

function hide(x, y, frame) {
  const { reach, dx } = scaleAt(x, y);
  const glow = Math.sin((FULL_TURN * (x + y)) / SIZE - turnOf(frame));
  if (reach > 0.88) return dab(glow > 0.3 ? dragon.glint : dragon.light);
  if (reach > 0.74) return dab(dragon.deep);
  if (glow > 0.72) return dab(dragon.light);
  if (glow > 0) return dab(dx < 0 ? dragon.mid : dragon.dark);
  return dab(dx < 0 ? dragon.dark : dragon.shade, 250);
}

function clawAt(x, y, cells) {
  const { x: dx, y: dy, heat } = gridSpot(x, y, { cells, seed: 521, scatter: 5 });
  const [along, across] = rotated(dx, dy, -1.05 + (heat > 0.5 ? 0.35 : 0));
  const length = 13;
  const wide = 1.9 * (1 - (along / length) ** 2);
  const cut = CLAWS.map((lane) => Math.abs(across - lane)).sort((a, b) => a - b)[0];
  return { depth: wide - cut, heat };
}

function scratches(x, y) {
  const { depth } = clawAt(x, y, 2);
  if (depth > 0) return dab(dark.light);
  return dab(dark.deep, TINT + 30);
}

function nightfall(x, y, frame) {
  const { depth, heat } = clawAt(x, y, 2);
  const isFresh = Math.floor(heat * 4) === frame;
  if (depth > 0.9) return dab(isFresh ? dark.glint : dark.blood);
  if (depth > 0) return dab(isFresh ? dark.blood : dark.dark);
  const level = smokeAt(x, y, turnOf(frame));
  if (level > 0.62) return dab(dark.dark, 250);
  return dab(level > 0.45 ? dark.shade : dark.deep, 250);
}

function petalAt(x, y, { turn, seed }) {
  const { x: dx, y: dy, heat } = gridSpot(x, y, { cells: 4, seed, scatter: 5 });
  const [along, across] = rotated(dx, dy, heat * FULL_TURN + turn);
  const wide = 3.6 * Math.sqrt(Math.max(0, 1 - (along / 6.5) ** 2)) * (along > 0 ? 1 : 0.65);
  if (Math.abs(along) > 6.5 || Math.abs(across) > wide || heat < 0.3) return null;
  return { along, across };
}

function sparkleAt(x, y, frame) {
  const { x: dx, y: dy, heat } = gridSpot(x, y, { cells: 2, seed: 533, scatter: 18 });
  const size = [2, 6, 9, 4][wrap(frame + Math.floor(heat * 4), 4)];
  return Math.sqrt(Math.abs(dx)) + Math.sqrt(Math.abs(dy)) < Math.sqrt(size);
}

function fallenPetals(x, y) {
  const petal = petalAt(x, y, { turn: 0, seed: 531 });
  if (petal) return dab(petal.across < 0 ? fairy.light : fairy.mid);
  return dab(fairy.shade, TINT);
}

function blossoms(x, y, frame) {
  if (sparkleAt(x, y, frame)) return dab(fairy.glint);
  const turn = turnOf(frame);
  const petal = petalAt(x, y, { turn, seed: 531 });
  if (petal) return dab(Math.abs(petal.across) < 0.6 ? fairy.dark : fairy.light);
  const band = Math.sin((FULL_TURN * (x + y + slideOf(frame))) / SIZE);
  const swirl = softNoise(x, y, { cell: 16, period: SIZE, seed: 532 }) + band * 0.25;
  if (swirl > 0.7) return dab(fairy.mid);
  return dab(swirl > 0.35 ? fairy.dark : fairy.shade, 250);
}

export const SPIRIT_GROUNDS = {
  psychic: { warning: halos, body: trance },
  ghost: { warning: haze, body: haunt },
  dragon: { warning: scaleRims, body: hide },
  dark: { warning: scratches, body: nightfall },
  fairy: { warning: fallenPetals, body: blossoms },
};
