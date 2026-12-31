import { ELEMENT_TILE as SIZE } from '../../../src/game/attacks/art/elementGeometry.js';
import { ballLight, softNoise } from '../../biomeArt/brush.js';
import { wrap } from '../shapes.js';
import { FULL_TURN, TINT, cellAt, dab, gridSpot, rampOf, slideOf, turnOf } from './texture.js';

const normal = rampOf('normal');
const electric = rampOf('electric');
const fighting = rampOf('fighting');
const ground = rampOf('ground');
const rock = rampOf('rock');
const steel = rampOf('steel');
const SHAKE = [0, 1, 0, -1];
const RAYS = 12;
const PLATE = 32;

function centered(value, side) {
  return wrap(value, side) - side / 2;
}

function sunburst(x, y, turn) {
  const dx = centered(x, SIZE);
  const dy = centered(y, SIZE);
  const ray = Math.sin(Math.atan2(dy, dx) * RAYS + turn);
  return { ray, distance: Math.hypot(dx, dy) };
}

function shockLines(x, y) {
  const { ray, distance } = sunburst(x, y, 0);
  if (Math.abs(distance - 20) < 1.1) return dab(normal.light);
  if (ray > 0.55 && distance > 6) return dab(normal.mid, 220);
  return dab(normal.shade, TINT);
}

function impact(x, y, frame) {
  const { ray, distance } = sunburst(x, y, turnOf(frame));
  const front = wrap(distance - slideOf(frame, 16), 16);
  if (front < 2) return dab(normal.glint);
  if (distance < 7) return dab(normal.glint);
  if (ray > 0.35) return dab(normal.light);
  return dab(ray > -0.35 ? normal.mid : normal.dark, 250);
}

function arcs(x, y, seed) {
  const jag = (softNoise(x, y, { cell: 4, period: SIZE, seed }) - 0.5) * 7;
  const { gap, heat } = cellAt(wrap(x + jag, SIZE), wrap(y - jag, SIZE), { cells: 3, seed });
  return { gap, heat };
}

function staticField(x, y) {
  const { gap } = arcs(x, y, 451);
  if (gap < 1.2) return dab(electric.light);
  return gap < 2.4 ? dab(electric.mid, 220) : dab(electric.shade, TINT);
}

function currents(x, y, frame) {
  const { gap, heat } = arcs(x, y, 451 + frame * 10);
  if (gap < 1.4) return dab(electric.glint);
  if (gap < 2.8) return dab(electric.light);
  if (gap < 4.6) return dab(electric.mid);
  if (gap < 6.4) return dab(electric.dark);
  return dab(heat > 0.7 ? electric.shade : electric.deep, 235);
}

function chevron(x, y, shift) {
  const rough = softNoise(x, y, { cell: 4, period: SIZE, seed: 461 }) * 4;
  return wrap(y + Math.abs(centered(x, PLATE)) * 0.9 + rough + shift, PLATE);
}

function stance(x, y) {
  const level = chevron(x, y, 0);
  if (level < 3) return dab(fighting.light);
  return level < 8 ? dab(fighting.mid, 220) : dab(fighting.shade, TINT);
}

function fury(x, y, frame) {
  const level = chevron(x, y, slideOf(frame, PLATE));
  if (level < 2.5) return dab(fighting.glint);
  if (level < 7) return dab(fighting.light);
  if (level < 15) return dab(fighting.mid);
  return dab(level < 23 ? fighting.dark : fighting.shade, 250);
}

function dryCracks(x, y) {
  const ragged = softNoise(x, y, { cell: 4, period: SIZE, seed: 471 }) * 2;
  const { gap } = cellAt(x, y, { cells: 3, seed: 472 });
  if (gap + ragged < 2.4) return dab(ground.deep);
  return gap + ragged < 4 ? dab(ground.light, 230) : dab(ground.dark, TINT);
}

function brokenEarth(x, y, frame) {
  const { gap, dx, dy, heat } = cellAt(x, y, { cells: 4, seed: 473 });
  const jolt = SHAKE[(frame + Math.floor(heat * 4)) % 4];
  const grain = softNoise(x, y, { cell: 4, period: SIZE, seed: 474 });
  if (gap < 2.6 + jolt) return dab(ground.deep);
  if (gap < 4.4 + jolt) return dab(dx + dy < 0 ? ground.glint : ground.shade);
  if (grain > 0.75) return dab(ground.light);
  return dab(heat + jolt * 0.2 > 0.5 ? ground.mid : ground.dark, 250);
}

function pebbles(x, y) {
  const { x: dx, y: dy, heat } = gridSpot(x, y, { cells: 4, seed: 481, scatter: 7 });
  const size = 1.6 + heat * 2.4;
  const light = ballLight(dx, dy, size);
  if (heat > 0.3 && light !== null) return dab(light > 0.6 ? rock.light : rock.dark);
  const { gap } = cellAt(x, y, { cells: 2, seed: 482 });
  return gap < 1.3 ? dab(rock.glint, 230) : dab(rock.deep, TINT + 20);
}

function rubble(x, y, frame) {
  const { gap, dx, dy, heat } = cellAt(x, y, { cells: 4, seed: 483 });
  if (gap < 1.7) return dab(rock.deep);
  const hop = SHAKE[(frame + Math.floor(heat * 4)) % 4];
  const light = (ballLight(dx, dy + hop, 13) ?? 0.2) + (heat - 0.5) * 0.25;
  if (light > 0.9) return dab(rock.glint);
  if (light > 0.74) return dab(rock.light);
  if (light > 0.52) return dab(rock.mid);
  return dab(light > 0.3 ? rock.dark : rock.shade);
}

function hazardStripes(x, y) {
  const stripe = wrap(x + y, 16);
  if (stripe < 1.5 || Math.abs(stripe - 8) < 0.8) return dab(steel.glint);
  return stripe < 8 ? dab(steel.mid, 200) : dab(steel.deep, TINT + 20);
}

function plates(x, y, frame) {
  const dx = centered(x, PLATE);
  const dy = centered(y, PLATE);
  const edge = PLATE / 2 - Math.max(Math.abs(dx), Math.abs(dy));
  if (edge < 1) return dab(steel.deep);
  if (edge < 2.4) return dab(dx + dy < 0 ? steel.glint : steel.shade);
  const rivet = Math.hypot(Math.abs(dx) - 10.5, Math.abs(dy) - 10.5);
  if (rivet < 1.8) return dab(rivet < 0.9 ? steel.glint : steel.shade);
  const shine = wrap(x + y - slideOf(frame), SIZE);
  if (shine < 7 || (shine > 10 && shine < 13)) return dab(steel.glint);
  if (Math.abs(dx) + Math.abs(dy) < 9) return dab(dx + dy < 0 ? steel.dark : steel.light);
  return dab(Math.sin((FULL_TURN * y) / 4) > 0 ? steel.mid : steel.dark, 250);
}

export const MATTER_GROUNDS = {
  normal: { warning: shockLines, body: impact },
  electric: { warning: staticField, body: currents },
  fighting: { warning: stance, body: fury },
  ground: { warning: dryCracks, body: brokenEarth },
  rock: { warning: pebbles, body: rubble },
  steel: { warning: hazardStripes, body: plates },
};
