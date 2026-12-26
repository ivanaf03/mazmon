import { directionBetween } from '../../core/movement/direction.js';
import { distanceBetween } from '../../core/combat/geometry.js';
import { findCover } from '../../core/navigation/cover.js';
import { createFlowField, nextStep } from '../../core/navigation/flowField.js';
import { centerOf, tileOf } from '../../core/rooms/tiles.js';

const STILL = Object.freeze({ x: 0, y: 0 });
const ARRIVAL_DISTANCE = 2;

export function feetOf(actor) {
  return actor.body.center;
}

export function createNavigator(room, terrain, { refreshMs }) {
  let fields = new Map();
  let targetTile = null;
  let sinceRefresh = refreshMs;
  let stale = true;
  room.onChange(() => {
    stale = true;
  });

  function update(delta, target) {
    sinceRefresh += delta;
    if (!stale && sinceRefresh < refreshMs) return;
    targetTile = tileOf(room.model, room.toLocal(target));
    fields = new Map();
    sinceRefresh = 0;
    stale = false;
  }

  function fieldFor(mode) {
    if (!fields.has(mode)) fields.set(mode, createFlowField(room.model, targetTile, mode));
    return fields.get(mode);
  }

  function stepAlongField(from, mode) {
    if (!targetTile) return STILL;
    const next = nextStep(fieldFor(mode), tileOf(room.model, room.toLocal(from)));
    if (!next) return STILL;
    return directionBetween(from, room.toWorld(centerOf(room.model, next)));
  }

  function moveToward(from, to, mode) {
    if (terrain.hasWalkingLine(from, to, mode)) return directionBetween(from, to);
    return stepAlongField(from, mode);
  }

  function canStep(from, direction, { distance, mode }) {
    const to = { x: from.x + direction.x * distance, y: from.y + direction.y * distance };
    return terrain.hasWalkingLine(from, to, mode) && !terrain.isInsideWall(to);
  }

  function routeToCover({ from, threat, mode }, rules) {
    const search = { from: room.toLocal(from), threat: room.toLocal(threat), mode };
    const tile = findCover(room.model, search, rules);
    return tile && { tile, field: createFlowField(room.model, tile, mode) };
  }

  function follow({ tile, field }, from) {
    const next = nextStep(field, tileOf(room.model, room.toLocal(from))) ?? tile;
    const spot = room.toWorld(centerOf(room.model, next));
    return distanceBetween(from, spot) <= ARRIVAL_DISTANCE ? STILL : directionBetween(from, spot);
  }

  return {
    update,
    moveToward,
    canStep,
    routeToCover,
    follow,
    hasClearShot: terrain.hasClearShot,
    isInsideWall: terrain.isInsideWall,
  };
}
