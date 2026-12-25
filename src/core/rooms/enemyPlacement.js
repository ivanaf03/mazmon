import { isWalkable } from './tiles.js';
import { centerTile } from './reach.js';

export const ENEMY_ROLES = Object.freeze({ ranged: 'ranged', melee: 'melee' });

function distance(first, second) {
  return Math.hypot(first.x - second.x, first.y - second.y);
}

function coverAround(room, tile, radius) {
  let cover = 0;
  for (let y = tile.y - radius; y <= tile.y + radius; y += 1) {
    for (let x = tile.x - radius; x <= tile.x + radius; x += 1) {
      if (!isWalkable(room, x, y)) cover += 1;
    }
  }
  return cover;
}

function describeSpawns(room, spawns, { entry, rules }) {
  const center = centerTile(room);
  const coverArea = (rules.coverRadius * 2 + 1) ** 2;
  const farthest = Math.hypot(room.width, room.height);
  return spawns.map((tile) => ({
    tile,
    fromEntry: distance(tile, entry),
    distanceScore: distance(tile, entry) / farthest,
    centerScore: 1 - distance(tile, center) / farthest,
    coverScore: coverAround(room, tile, rules.coverRadius) / coverArea,
  }));
}

function scoreFor(role, spawn, rules) {
  if (role === ENEMY_ROLES.ranged) {
    return spawn.distanceScore + spawn.coverScore * rules.coverWeight;
  }
  return spawn.centerScore;
}

function safeSpawns(described, count, minimum) {
  const safe = described.filter((spawn) => spawn.fromEntry >= minimum);
  if (safe.length >= count) return safe;
  return [...described].sort((first, second) => second.fromEntry - first.fromEntry).slice(0, count);
}

function rolesInOrder(roles) {
  const indexes = roles.map((role, index) => ({ role, index }));
  const ranged = indexes.filter((entry) => entry.role === ENEMY_ROLES.ranged);
  const melee = indexes.filter((entry) => entry.role !== ENEMY_ROLES.ranged);
  return [...ranged, ...melee];
}

export function placeEnemies(room, { spawns, entry, roles, rules }, roll) {
  const walkable = spawns.filter((tile) => isWalkable(room, tile.x, tile.y));
  const described = describeSpawns(room, walkable, { entry, rules });
  let free = safeSpawns(described, roles.length, rules.minimumPlayerDistance);
  const placed = new Array(roles.length).fill(null);
  for (const { role, index } of rolesInOrder(roles)) {
    if (free.length === 0) free = described;
    const scored = free.map((spawn) => ({
      spawn,
      score: scoreFor(role, spawn, rules) + roll() * rules.jitter,
    }));
    const best = scored.reduce((top, entry) => (entry.score > top.score ? entry : top));
    placed[index] = best.spawn.tile;
    free = free.filter((spawn) => spawn !== best.spawn);
  }
  return placed;
}
