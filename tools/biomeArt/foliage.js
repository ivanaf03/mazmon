import { ballLight, eachPixel, hash, toneAt } from './brush.js';

const LEAF_GRID = 4;
const LEAF_GAIN = 0.34;
const EDGE_DARKENING = 0.55;
const UNDERSIDE = 0.35;

function leafLight(x, y, seed) {
  const row = Math.floor(y / LEAF_GRID);
  const shifted = x + (row % 2) * (LEAF_GRID / 2) + Math.floor(hash(row, 0, seed) * LEAF_GRID);
  const column = Math.floor(shifted / LEAF_GRID);
  const localX = shifted - column * LEAF_GRID;
  const localY = y - row * LEAF_GRID;
  const lift = hash(column, row, seed) - 0.5;
  const slope = (LEAF_GRID - 1 - localY - Math.abs(localX - 1)) / LEAF_GRID;
  return lift + (slope - 0.4) * 0.6;
}

function clumpAt(clumps, x, y) {
  let best = null;
  for (const clump of clumps) {
    const light = ballLight(x + 0.5 - clump.x, y + 0.5 - clump.y, clump.radius);
    if (light === null) continue;
    const reach = Math.hypot(x + 0.5 - clump.x, y + 0.5 - clump.y) / clump.radius;
    const front = (clump.front ?? 0) + (1 - reach);
    if (!best || front > best.front) best = { light, reach, front, clump };
  }
  return best;
}

export function paintFoliage(canvas, clumps, { ramp, seed }) {
  eachPixel({ width: canvas.width, height: canvas.height }, (x, y) => {
    const hit = clumpAt(clumps, x, y);
    if (!hit) return;
    const rim = hit.reach > 0.82 ? EDGE_DARKENING : 1;
    const under = y > hit.clump.y ? 1 - UNDERSIDE * ((y - hit.clump.y) / hit.clump.radius) : 1;
    const light = hit.light * rim * under + leafLight(x, y, seed) * LEAF_GAIN;
    canvas.set(x, y, toneAt(ramp, light * 0.95 + (hit.clump.lift ?? 0)));
  });
}
