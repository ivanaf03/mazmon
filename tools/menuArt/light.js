import { hash, softNoise, toneAt } from '../biomeArt/brush.js';
import { HALL, TORCHES } from './hallPlan.js';

const AMBIENT = 0.17;
const TORCH = { reach: 52, strength: 0.76, lift: 12 };
const FLOOR_LIGHT = { reach: 70, strength: 0.44, squash: 1.9 };
const GRAIN = { cell: 10, period: 640, weight: 0.07 };
const SPECKLE = 0.035;
const EDGE = { start: 0.62, weight: 0.5 };

function glow(distance, { reach, strength }) {
  return strength / (1 + (distance / reach) ** 2) ** 1.5;
}

function edgeShade(x) {
  const across = Math.abs(x / HALL.width - 0.5) * 2;
  return 1 - Math.max(0, across - EDGE.start) * EDGE.weight;
}

export function wallLight(x, y) {
  const torches = TORCHES.reduce(
    (total, torch) => total + glow(Math.hypot(x - torch.x, y - torch.y + TORCH.lift), TORCH),
    0,
  );
  return (AMBIENT + torches) * edgeShade(x);
}

export function floorLight(x, y) {
  const torches = TORCHES.reduce(
    (total, torch) =>
      total + glow(Math.hypot(x - torch.x, (y - HALL.floorY) * FLOOR_LIGHT.squash), FLOOR_LIGHT),
    0,
  );
  return (AMBIENT + torches) * edgeShade(x);
}

export function paintLit(canvas, { x, y }, { ramp, light, relief = 0, seed = 0 }) {
  const grain = (softNoise(x, y, { ...GRAIN, seed }) - 0.5) * GRAIN.weight;
  const speckle = (hash(x, y, seed) - 0.5) * SPECKLE;
  canvas.set(x, y, toneAt(ramp, light * (1 + relief) + (grain + speckle) * (0.4 + light)));
}
