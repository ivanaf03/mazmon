import { placeEnemies } from '../../core/rooms/enemyPlacement.js';
import { centerTile, nearestWalkable } from '../../core/rooms/reach.js';
import { entryTile, spawnsNamed } from '../../core/rooms/spawns.js';
import { centerOf } from '../../core/rooms/tiles.js';

function actorPositionAt(room, localFeet, feet) {
  const world = room.toWorld(localFeet);
  return { x: world.x, y: world.y - feet.belowCenter };
}

export function entryPosition(room, { layout, sides, feet, entrySide }) {
  const tile = entryTile(layout, sides, entrySide);
  return actorPositionAt(room, centerOf(room.model, tile), feet);
}

export function centerPosition(room, feet) {
  const tile = nearestWalkable(room.model, centerTile(room.model));
  return actorPositionAt(room, centerOf(room.model, tile), feet);
}

export function entryTileOf({ layout, sides, entrySide }) {
  return entryTile(layout, sides, entrySide);
}

export function enemyPositions(room, placement, roll) {
  const { layout, playerTile, roles, rules, feet } = placement;
  const spawns = spawnsNamed(room.model.spawns, layout.spawnNames.enemy).map((spawn) => ({
    x: spawn.tileX,
    y: spawn.tileY,
  }));
  const tiles = placeEnemies(room.model, { spawns, entry: playerTile, roles, rules }, roll);
  return tiles.map((tile) => actorPositionAt(room, centerOf(room.model, tile), feet));
}

export function namedSpawnPosition(room, { name, feet }) {
  const [spawn] = spawnsNamed(room.model.spawns, name);
  return actorPositionAt(room, spawn, feet);
}
