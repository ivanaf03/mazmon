import { joinsAll, pathTargets } from '../../src/core/rooms/clearance.js';
import { frontTiles } from '../../src/core/rooms/doors.js';
import { reachableTiles, walkableTiles } from '../../src/core/rooms/reach.js';
import { isWalkable, pieceAt, tileKey } from '../../src/core/rooms/tiles.js';

function describeTile(tile) {
  return `${tile.x},${tile.y}`;
}

function checkDoors(room, layout) {
  return Object.entries(layout.doors).flatMap(([side, door]) => {
    const errors = door.tiles
      .filter((tile) => pieceAt(room, layout.outerLayer, tile.x, tile.y) !== door.open)
      .map((tile) => `${side} door: tile ${describeTile(tile)} is not drawn open`);
    const blocked = frontTiles(door, layout.doorClearance).filter(
      (tile) => !isWalkable(room, tile.x, tile.y),
    );
    return [
      ...errors,
      ...blocked.map((tile) => `${side} door: tile ${describeTile(tile)} in front must be free`),
    ];
  });
}

function distanceToDoors(tile, layout) {
  const doorTiles = Object.values(layout.doors).flatMap((door) => door.tiles);
  return Math.min(
    ...doorTiles.map((door) => Math.max(Math.abs(door.x - tile.x), Math.abs(door.y - tile.y))),
  );
}

function checkSpawn(room, spawn, context) {
  const { layout, reached } = context;
  const tile = { x: spawn.tileX, y: spawn.tileY };
  const label = `spawn "${spawn.name}" at ${describeTile(tile)}`;
  const knownNames = Object.values(layout.spawnNames);
  if (!knownNames.includes(spawn.name))
    return [`${label}: name must be ${knownNames.join(' or ')}`];
  if (!isWalkable(room, tile.x, tile.y)) return [`${label}: not walkable`];
  const errors = [];
  if (!reached.has(tileKey(room, tile.x, tile.y))) errors.push(`${label}: unreachable`);
  if (distanceToDoors(tile, layout) < layout.spawnDoorDistance) {
    errors.push(`${label}: closer than ${layout.spawnDoorDistance} tiles to a door`);
  }
  return errors;
}

function checkEnemyCount(room, layout) {
  if (room.roomClass !== layout.combatClass) return [];
  const count = room.spawns.filter((spawn) => spawn.name === layout.spawnNames.enemy).length;
  const { min, max } = layout.enemySpawns;
  if (count >= min && count <= max) return [];
  return [`enemy spawns: ${count}, a combat room needs ${min} to ${max}`];
}

function checkReachability(room, reached) {
  return walkableTiles(room)
    .filter((tile) => !reached.has(tileKey(room, tile.x, tile.y)))
    .map((tile) => `floor: unreachable tile ${describeTile(tile)}`);
}

function checkWidePath(room, layout) {
  if (joinsAll(room, pathTargets(room, layout.doors), layout.pathWidth)) return [];
  return [`path: doors and spawns need a ${layout.pathWidth} tile path between them`];
}

function checkArena(room, { bossClass, interior }) {
  if (room.roomClass !== bossClass) return [];
  const { left, right, top, bottom } = interior;
  const isInterior = ({ x, y }) => x >= left && x <= right && y >= top && y <= bottom;
  const open = walkableTiles(room).filter(isInterior).length;
  const total = (right - left + 1) * (bottom - top + 1);
  return open === total ? [] : [`arena: ${total - open} tiles are not open floor`];
}

export function checkLayout(room, layout) {
  const entrances = Object.values(layout.doors).flatMap((door) => frontTiles(door, 1));
  const reached = reachableTiles(room, entrances);
  return [
    ...checkDoors(room, layout),
    ...checkEnemyCount(room, layout),
    ...room.spawns.flatMap((spawn) => checkSpawn(room, spawn, { layout, reached })),
    ...checkReachability(room, reached),
    ...checkWidePath(room, layout),
    ...checkArena(room, layout),
  ];
}
