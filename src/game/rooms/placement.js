import { placeEnemies } from '../../core/rooms/enemyPlacement.js';
import { SCATTER, formationTiles, pickFormation } from '../../core/rooms/formations.js';
import {
  centerTile,
  nearestApart,
  nearestWalkable,
  walkableTiles,
} from '../../core/rooms/reach.js';
import { entryTile, spawnsNamed } from '../../core/rooms/spawns.js';
import { centerOf, tileOf } from '../../core/rooms/tiles.js';

function actorPositionAt(room, localFeet, feet) {
  const world = room.toWorld(localFeet);
  return { x: world.x, y: world.y - feet.belowCenter };
}

export function entryPosition(room, { layout, sides, feet, entrySide }) {
  const tile = entryTile(layout, sides, entrySide);
  return actorPositionAt(room, centerOf(room.model, tile), feet);
}

function openPositionAt(room, tile, feet) {
  const openTile = nearestWalkable(room.model, tile);
  return actorPositionAt(room, centerOf(room.model, openTile), feet);
}

export function centerPosition(room, feet) {
  return openPositionAt(room, centerTile(room.model), feet);
}

export function openPositionNear(room, point, feet) {
  return openPositionAt(room, tileOf(room.model, room.toLocal(point)), feet);
}

export function openPositionsNear(room, points, feet) {
  const wanted = points.map((point) => tileOf(room.model, room.toLocal(point)));
  return nearestApart(room.model, wanted).map((tile, index) => {
    const isFree = tile.x === wanted[index].x && tile.y === wanted[index].y;
    return isFree ? points[index] : actorPositionAt(room, centerOf(room.model, tile), feet);
  });
}

export function entryTileOf({ layout, sides, entrySide }) {
  return entryTile(layout, sides, entrySide);
}

function scatteredTiles(room, { layout, playerTile, roles, rules }, roll) {
  const marked = spawnsNamed(room.model.spawns, layout.spawnNames.enemy).map((spawn) => ({
    x: spawn.tileX,
    y: spawn.tileY,
  }));
  const spawns = marked.length > 0 ? marked : walkableTiles(room.model);
  return placeEnemies(room.model, { spawns, entry: playerTile, roles, rules }, roll);
}

export function enemyPositions(room, placement, roll) {
  const { playerTile, roles, formations, moment, feet } = placement;
  const formation = pickFormation(formations[moment], roll);
  const tiles =
    formation === SCATTER
      ? scatteredTiles(room, placement, roll)
      : formationTiles(
          room.model,
          {
            formation,
            player: playerTile,
            roles,
            minimumDistance: formations.playerDistance[moment],
            rules: formations,
          },
          roll,
        );
  return tiles.map((tile) => actorPositionAt(room, centerOf(room.model, tile), feet));
}

export function namedSpawnPosition(room, { name, feet }) {
  const [spawn] = spawnsNamed(room.model.spawns, name);
  return actorPositionAt(room, spawn, feet);
}
