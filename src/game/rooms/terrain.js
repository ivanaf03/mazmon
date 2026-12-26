import { hasLineOfSight, hasWalkingLine } from '../../core/navigation/lineOfSight.js';
import { isBreakable, obstacleRemoval } from '../../core/rooms/obstacles.js';
import { castRay } from '../../core/rooms/raycast.js';
import { nearestWalkable } from '../../core/rooms/reach.js';
import { centerOf, isOuterSolid, isWalkable, stopsAttack, tileOf } from '../../core/rooms/tiles.js';

const BREAK_RULE = 'break';
const BLOCK_RULE = 'block';

const IGNORE_BREAK = () => {};

const LANDING_STEP = 6;
const HALF = 2;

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

  function isInsideWall(point) {
    const tile = localTile(point);
    return stopsAttack(room.model, tile.x, tile.y, BLOCK_RULE);
  }

  function clipLine(from, to, rule) {
    const segment = { from: room.toLocal(from), to: room.toLocal(to) };
    const hit = castRay(room.model, segment, (model, x, y) => stopsAttack(model, x, y, rule));
    if (!hit) return { end: to, brokenTile: null };
    return { end: room.toWorld(hit.point), brokenTile: breaksAt(hit.tile, rule) ? hit.tile : null };
  }

  function fitsAt({ movementMode, feet }, { x, y }) {
    const corners = [-1, 1].flatMap((sideX) =>
      [-1, 1].map((sideY) => ({
        x: x + (sideX * feet.width) / HALF,
        y: y + feet.belowCenter + (sideY * feet.height) / HALF,
      })),
    );
    return corners
      .map(localTile)
      .every((tile) => isWalkable(room.model, tile.x, tile.y, movementMode));
  }

  function landingSpot(actor, target) {
    const steps = Math.ceil(Math.hypot(target.x - actor.x, target.y - actor.y) / LANDING_STEP);
    for (let step = steps; step > 0; step -= 1) {
      const ratio = step / steps;
      const spot = {
        x: actor.x + (target.x - actor.x) * ratio,
        y: actor.y + (target.y - actor.y) * ratio,
      };
      if (fitsAt(actor, spot)) return spot;
    }
    return { x: actor.x, y: actor.y };
  }

  function settle(actor) {
    if (fitsAt(actor, actor)) return;
    const feetTile = localTile({ x: actor.x, y: actor.feetY() });
    const tile = nearestWalkable(room.model, feetTile, actor.movementMode);
    const center = room.toWorld(centerOf(room.model, tile));
    actor.teleport({ x: center.x, y: center.y - actor.feet.belowCenter });
  }

  return {
    landingSpot,
    settle,
    tileAt: localTile,
    attackStopAt,
    breakAt,
    isInsideWall,
    clipLine,
    hasClearShot: (from, to, rule) =>
      hasLineOfSight(room.model, room.toLocal(from), room.toLocal(to), rule),
    hasWalkingLine: (from, to, mode) =>
      hasWalkingLine(room.model, room.toLocal(from), room.toLocal(to), mode),
  };
}
