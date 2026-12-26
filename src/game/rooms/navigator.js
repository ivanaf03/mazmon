import { directionBetween } from '../../core/movement/direction.js';
import { createFlowField, nextStep } from '../../core/navigation/flowField.js';
import { centerOf, tileOf } from '../../core/rooms/tiles.js';

const STILL = Object.freeze({ x: 0, y: 0 });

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

  return {
    update,
    moveToward,
    hasClearShot: terrain.hasClearShot,
    isInsideWall: terrain.isInsideWall,
  };
}
