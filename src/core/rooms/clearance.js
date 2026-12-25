import { frontTiles } from './doors.js';
import { isWalkable, tileKey } from './tiles.js';

const STEPS = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];
const DOOR_DEPTH = 1;

function isOpenSquare(room, corner, width) {
  for (let dy = 0; dy < width; dy += 1) {
    for (let dx = 0; dx < width; dx += 1) {
      if (!isWalkable(room, corner.x + dx, corner.y + dy)) return false;
    }
  }
  return true;
}

function squaresHolding(tile, width) {
  const corners = [];
  for (let dy = 0; dy < width; dy += 1) {
    for (let dx = 0; dx < width; dx += 1) corners.push({ x: tile.x - dx, y: tile.y - dy });
  }
  return corners;
}

function coverSquare(room, covered, corner, width) {
  for (let dy = 0; dy < width; dy += 1) {
    for (let dx = 0; dx < width; dx += 1) covered.add(tileKey(room, corner.x + dx, corner.y + dy));
  }
}

export function wideReach(room, start, width) {
  const seen = new Set();
  const covered = new Set();
  const queue = squaresHolding(start, width).filter((corner) => isOpenSquare(room, corner, width));
  queue.forEach((corner) => seen.add(tileKey(room, corner.x, corner.y)));
  while (queue.length > 0) {
    const corner = queue.shift();
    coverSquare(room, covered, corner, width);
    for (const step of STEPS) {
      const next = { x: corner.x + step.x, y: corner.y + step.y };
      const key = tileKey(room, next.x, next.y);
      if (seen.has(key) || !isOpenSquare(room, next, width)) continue;
      seen.add(key);
      queue.push(next);
    }
  }
  return covered;
}

export function joinsAll(room, tiles, width) {
  if (tiles.length === 0) return true;
  const covered = wideReach(room, tiles[0], width);
  return tiles.every((tile) => covered.has(tileKey(room, tile.x, tile.y)));
}

export function pathTargets(room, doors) {
  const doorFronts = Object.values(doors).flatMap((door) => frontTiles(door, DOOR_DEPTH));
  const spawnTiles = room.spawns.map((spawn) => ({ x: spawn.tileX, y: spawn.tileY }));
  return [...doorFronts, ...spawnTiles];
}

export function blockedShare(room, interior) {
  let blocked = 0;
  let total = 0;
  for (let y = interior.top; y <= interior.bottom; y += 1) {
    for (let x = interior.left; x <= interior.right; x += 1) {
      total += 1;
      if (!isWalkable(room, x, y)) blocked += 1;
    }
  }
  return blocked / total;
}
