import { distanceBetween } from '../combat/geometry.js';
import { centerOf, stopsAttack, tileOf } from '../rooms/tiles.js';
import { createFlowField, distanceAt } from './flowField.js';
import { hasLineOfSight } from './lineOfSight.js';

const BLOCK_RULE = 'block';

function tilesAround(tile, steps) {
  const side = steps * 2 + 1;
  return Array.from({ length: side * side }, (unused, index) => ({
    x: tile.x - steps + (index % side),
    y: tile.y - steps + Math.floor(index / side),
  }));
}

export function findCover(room, { from, threat, mode }, { maxSteps, minimumDistance }) {
  const origin = tileOf(room, from);
  const reach = createFlowField(room, origin, mode);
  const isHidden = (tile) => {
    const center = centerOf(room, tile);
    return (
      !stopsAttack(room, tile.x, tile.y, BLOCK_RULE) &&
      distanceBetween(center, threat) >= minimumDistance &&
      !hasLineOfSight(room, threat, center, BLOCK_RULE)
    );
  };
  const [nearest] = tilesAround(origin, maxSteps)
    .map((tile) => ({ tile, steps: distanceAt(reach, tile) }))
    .filter(({ steps }) => steps <= maxSteps)
    .sort((first, second) => first.steps - second.steps)
    .filter(({ tile }) => isHidden(tile));
  return nearest?.tile ?? null;
}
