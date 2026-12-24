import { directionBetween } from '../../core/movement/direction.js';
import { createFlowField, nextStep } from '../../core/navigation/flowField.js';
import { centerOf, tileOf } from '../../core/rooms/tiles.js';

const STILL = Object.freeze({ x: 0, y: 0 });

export function feetOf(actor) {
  return actor.body.center;
}

export function createNavigator(room, terrain, { refreshMs }) {
  let field = null;
  let sinceRefresh = refreshMs;
  let stale = true;
  room.onChange(() => {
    stale = true;
  });

  function update(delta, target) {
    sinceRefresh += delta;
    if (!stale && sinceRefresh < refreshMs) return;
    field = createFlowField(room.model, tileOf(room.model, room.toLocal(target)));
    sinceRefresh = 0;
    stale = false;
  }

  function stepAlongField(from) {
    const next = field && nextStep(field, tileOf(room.model, room.toLocal(from)));
    if (!next) return STILL;
    return directionBetween(from, room.toWorld(centerOf(room.model, next)));
  }

  function moveToward(from, to) {
    if (terrain.hasWalkingLine(from, to)) return directionBetween(from, to);
    return stepAlongField(from);
  }

  return { update, moveToward, hasClearShot: terrain.hasClearShot };
}
