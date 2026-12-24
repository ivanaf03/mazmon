import { castRay } from '../rooms/raycast.js';
import { isWalkable, stopsAttack, tileOf } from '../rooms/tiles.js';

function blocksWalking(room, x, y) {
  return !isWalkable(room, x, y);
}

function isClear(room, segment, stops) {
  const hit = castRay(room, segment, stops);
  if (!hit) return true;
  const end = tileOf(room, segment.to);
  return hit.tile.x === end.x && hit.tile.y === end.y;
}

export function hasLineOfSight(room, from, to, rule) {
  return isClear(room, { from, to }, (target, x, y) => stopsAttack(target, x, y, rule));
}

export function hasWalkingLine(room, from, to) {
  return isClear(room, { from, to }, blocksWalking);
}
