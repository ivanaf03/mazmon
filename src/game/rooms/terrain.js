import { hasLineOfSight, hasWalkingLine } from '../../core/navigation/lineOfSight.js';
import { isBreakable, obstacleRemoval } from '../../core/rooms/obstacles.js';
import { castRay } from '../../core/rooms/raycast.js';
import { isOuterSolid, stopsAttack, tileOf } from '../../core/rooms/tiles.js';

const BREAK_RULE = 'break';

const IGNORE_BREAK = () => {};

export function createTerrain(room, onBreak = IGNORE_BREAK) {
  const localTile = (point) => tileOf(room.model, room.toLocal(point));

  function breaksAt(tile, rule) {
    return (
      rule === BREAK_RULE &&
      !isOuterSolid(room.model, tile.x, tile.y) &&
      isBreakable(room.model, tile.x, tile.y)
    );
  }

  function breakAt(tile) {
    const removal = obstacleRemoval(room.model, tile.x, tile.y);
    if (removal.length === 0) return;
    room.change(room.model.rules.breakableLayer, removal);
    onBreak(removal);
  }

  function attackStopAt(tile, rule) {
    if (!stopsAttack(room.model, tile.x, tile.y, rule)) return null;
    return { breaks: breaksAt(tile, rule) };
  }

  function clipLine(from, to, rule) {
    const segment = { from: room.toLocal(from), to: room.toLocal(to) };
    const hit = castRay(room.model, segment, (model, x, y) => stopsAttack(model, x, y, rule));
    if (!hit) return { end: to, brokenTile: null };
    return { end: room.toWorld(hit.point), brokenTile: breaksAt(hit.tile, rule) ? hit.tile : null };
  }

  return {
    tileAt: localTile,
    attackStopAt,
    breakAt,
    clipLine,
    hasClearShot: (from, to, rule) =>
      hasLineOfSight(room.model, room.toLocal(from), room.toLocal(to), rule),
    hasWalkingLine: (from, to) => hasWalkingLine(room.model, room.toLocal(from), room.toLocal(to)),
  };
}
