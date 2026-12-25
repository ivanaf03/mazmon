import { centerTile, nearestWalkable } from '../../core/rooms/reach.js';
import { entryTile, pickSpawns, spawnsNamed } from '../../core/rooms/spawns.js';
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

export function enemyPositions(room, { layout, count, feet }, roll) {
  const spawns = pickSpawns(room.model.spawns, { name: layout.spawnNames.enemy, count }, roll);
  return spawns.map((spawn) => actorPositionAt(room, spawn, feet));
}

export function namedSpawnPosition(room, { name, feet }) {
  const [spawn] = spawnsNamed(room.model.spawns, name);
  return actorPositionAt(room, spawn, feet);
}
