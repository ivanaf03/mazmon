import { joinsAll, pathTargets } from '../../src/core/rooms/clearance.js';
import { frontTiles } from '../../src/core/rooms/doors.js';
import { reachableTiles, walkableTiles } from '../../src/core/rooms/reach.js';
import { isWalkable, pieceAt, tileKey, withPieces } from '../../src/core/rooms/tiles.js';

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

function slotTiles(slot) {
  const tiles = [];
  for (let y = slot.y; y < slot.y + slot.height; y += 1) {
    for (let x = slot.x; x < slot.x + slot.width; x += 1) tiles.push({ x, y });
  }
  return tiles;
}

function checkSlot(room, slot, layout) {
  const label = `slot at ${describeTile(slot)}`;
  const sized = layout.slots.sizes.some(
    (size) => size.width === slot.width && size.height === slot.height,
  );
  if (!sized) return [`${label}: size ${slot.width}x${slot.height} is not a slot size`];
  const tiles = slotTiles(slot);
  const errors = [];
  if (tiles.some((tile) => !isWalkable(room, tile.x, tile.y)))
    errors.push(`${label}: not on free floor`);
  const spawnInside = room.spawns.some((spawn) =>
    tiles.some((tile) => tile.x === spawn.tileX && tile.y === spawn.tileY),
  );
  if (spawnInside) errors.push(`${label}: covers a spawn point`);
  const doorFront = Object.values(layout.doors).flatMap((door) =>
    frontTiles(door, layout.doorClearance),
  );
  if (tiles.some((tile) => doorFront.some((front) => front.x === tile.x && front.y === tile.y))) {
    errors.push(`${label}: covers the free tiles in front of a door`);
  }
  return errors;
}

function checkSlots(room, layout) {
  const { min, max } = layout.slots;
  const count = room.slots.length;
  const errors =
    count >= min && count <= max ? [] : [`slots: ${count}, a room needs ${min} to ${max}`];
  const slotErrors = room.slots.flatMap((slot) => checkSlot(room, slot, layout));
  if (slotErrors.length > 0) return [...errors, ...slotErrors];
  const filledChanges = room.slots.flatMap(slotTiles).map((tile) => ({
    ...tile,
    piece: layout.wallTiles.fill,
  }));
  const filled = withPieces(room, layout.outerLayer, filledChanges);
  if (joinsAll(filled, pathTargets(room, layout.doors), layout.pathWidth)) return errors;
  return [
    ...errors,
    `path: with every slot full, doors and spawns lose the ${layout.pathWidth} tile path`,
  ];
}

function checkWidePath(room, layout) {
  if (joinsAll(room, pathTargets(room, layout.doors), layout.pathWidth)) return [];
  return [`path: doors and spawns need a ${layout.pathWidth} tile path between them`];
}

export function checkLayout(room, layout, { hasSlots }) {
  const entrances = Object.values(layout.doors).flatMap((door) => frontTiles(door, 1));
  const reached = reachableTiles(room, entrances);
  return [
    ...checkDoors(room, layout),
    ...checkEnemyCount(room, layout),
    ...room.spawns.flatMap((spawn) => checkSpawn(room, spawn, { layout, reached })),
    ...checkReachability(room, reached),
    ...(hasSlots ? checkSlots(room, layout) : checkWidePath(room, layout)),
  ];
}
