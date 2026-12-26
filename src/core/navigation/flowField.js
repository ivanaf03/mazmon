import { isWalkable } from '../rooms/tiles.js';

const ORTHOGONAL = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];
const DIAGONAL = [
  { x: 1, y: 1 },
  { x: 1, y: -1 },
  { x: -1, y: 1 },
  { x: -1, y: -1 },
];
const NEIGHBORS = [...ORTHOGONAL, ...DIAGONAL];

function indexOf(field, tile) {
  return tile.y * field.width + tile.x;
}

function isOpen(field, x, y) {
  if (x < 0 || y < 0 || x >= field.width || y >= field.height) return false;
  return field.walkable[y * field.width + x];
}

function canStep(field, from, offset) {
  const to = { x: from.x + offset.x, y: from.y + offset.y };
  if (!isOpen(field, to.x, to.y)) return false;
  if (offset.x === 0 || offset.y === 0) return true;
  return isOpen(field, from.x + offset.x, from.y) && isOpen(field, from.x, from.y + offset.y);
}

function walkableCells(room, mode) {
  return Array.from({ length: room.width * room.height }, (unused, index) =>
    isWalkable(room, index % room.width, Math.floor(index / room.width), mode),
  );
}

function fillDistances(field, target) {
  const queue = [target];
  field.distances[indexOf(field, target)] = 0;
  while (queue.length > 0) {
    const current = queue.shift();
    const distance = field.distances[indexOf(field, current)];
    for (const offset of NEIGHBORS) {
      if (!canStep(field, current, offset)) continue;
      const next = { x: current.x + offset.x, y: current.y + offset.y };
      if (field.distances[indexOf(field, next)] !== Infinity) continue;
      field.distances[indexOf(field, next)] = distance + 1;
      queue.push(next);
    }
  }
}

export function createFlowField(room, target, mode) {
  const field = {
    width: room.width,
    height: room.height,
    walkable: walkableCells(room, mode),
    distances: Array.from({ length: room.width * room.height }, () => Infinity),
  };
  if (target.x >= 0 && target.y >= 0 && target.x < room.width && target.y < room.height) {
    fillDistances(field, target);
  }
  return field;
}

export function distanceAt(field, tile) {
  if (tile.x < 0 || tile.y < 0 || tile.x >= field.width || tile.y >= field.height) return Infinity;
  return field.distances[indexOf(field, tile)];
}

export function nextStep(field, tile) {
  let best = null;
  let bestDistance = distanceAt(field, tile);
  for (const offset of NEIGHBORS) {
    if (!canStep(field, tile, offset)) continue;
    const next = { x: tile.x + offset.x, y: tile.y + offset.y };
    const distance = distanceAt(field, next);
    if (distance >= bestDistance) continue;
    best = next;
    bestDistance = distance;
  }
  return best;
}
