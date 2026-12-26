import { isWalkable, tileKey } from './tiles.js';

const STEPS = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

export function reachableTiles(room, starts) {
  const reached = new Set();
  const queue = starts.filter((tile) => isWalkable(room, tile.x, tile.y));
  queue.forEach((tile) => reached.add(tileKey(room, tile.x, tile.y)));
  while (queue.length > 0) {
    const current = queue.shift();
    for (const step of STEPS) {
      const next = { x: current.x + step.x, y: current.y + step.y };
      const key = tileKey(room, next.x, next.y);
      if (reached.has(key) || !isWalkable(room, next.x, next.y)) continue;
      reached.add(key);
      queue.push(next);
    }
  }
  return reached;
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

export function nearestWalkable(room, tile, mode) {
  return walkableTiles(room, mode).reduce((nearest, candidate) =>
    squaredDistance(candidate, tile) < squaredDistance(nearest, tile) ? candidate : nearest,
  );
}

export function centerTile(room) {
  return { x: Math.floor(room.width / 2), y: Math.floor(room.height / 2) };
}
