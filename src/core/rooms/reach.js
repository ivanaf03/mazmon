import { frontTiles } from './doors.js';
import { isWalkable, tileKey } from './tiles.js';

const DOOR_DEPTH = 1;

const STEPS = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

export function reachableTiles(room, starts, mode) {
  const reached = new Set();
  const queue = starts.filter((tile) => isWalkable(room, tile.x, tile.y, mode));
  queue.forEach((tile) => reached.add(tileKey(room, tile.x, tile.y)));
  while (queue.length > 0) {
    const current = queue.shift();
    for (const step of STEPS) {
      const next = { x: current.x + step.x, y: current.y + step.y };
      const key = tileKey(room, next.x, next.y);
      if (reached.has(key) || !isWalkable(room, next.x, next.y, mode)) continue;
      reached.add(key);
      queue.push(next);
    }
  }
  return reached;
}

export function connectedTiles(room, mode) {
  const starts = Object.values(room.rules.doors).flatMap((door) => frontTiles(door, DOOR_DEPTH));
  return reachableTiles(room, starts, mode);
}

export function walkableTiles(room, mode) {
  const tiles = [];
  for (let y = 0; y < room.height; y += 1) {
    for (let x = 0; x < room.width; x += 1) {
      if (isWalkable(room, x, y, mode)) tiles.push({ x, y });
    }
  }
  return tiles;
}

function squaredDistance(first, second) {
  return (first.x - second.x) ** 2 + (first.y - second.y) ** 2;
}

function closestTo(tile, candidates) {
  return candidates.reduce((nearest, candidate) =>
    squaredDistance(candidate, tile) < squaredDistance(nearest, tile) ? candidate : nearest,
  );
}

function openTiles(room, mode) {
  const connected = connectedTiles(room, mode);
  return walkableTiles(room, mode).filter(({ x, y }) => connected.has(tileKey(room, x, y)));
}

export function nearestWalkable(room, tile, mode) {
  return closestTo(tile, openTiles(room, mode));
}

export function nearestApart(room, tiles) {
  let free = openTiles(room);
  return tiles.map((tile) => {
    const nearest = closestTo(tile, free);
    free = free.filter((candidate) => candidate !== nearest);
    return nearest;
  });
}

export function centerTile(room) {
  return { x: Math.floor(room.width / 2), y: Math.floor(room.height / 2) };
}
