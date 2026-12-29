import Phaser from 'phaser';
import { hasLineOfSight, hasWalkingLine } from '../../core/navigation/lineOfSight.js';
import { isBreakable, obstacleRemoval } from '../../core/rooms/obstacles.js';
import { castRay } from '../../core/rooms/raycast.js';
import { connectedTiles, nearestWalkable } from '../../core/rooms/reach.js';
import {
  centerOf,
  isOuterSolid,
  isPerimeter,
  isWalkable,
  stopsAttack,
  tileKey,
  tileOf,
} from '../../core/rooms/tiles.js';

const BREAK_RULE = 'break';
const BLOCK_RULE = 'block';

const IGNORE_BREAK = () => {};

const LANDING_STEP = 6;
const HALF = 2;
const EDGE_TOLERANCE = 1;

export function createTerrain(room, onBreak = IGNORE_BREAK) {
  const localTile = (point) => tileOf(room.model, room.toLocal(point));

  const walksTo = (from, to, mode) =>
    hasWalkingLine(room.model, room.toLocal(from), room.toLocal(to), mode);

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
    return hit ? room.toWorld(hit.point) : to;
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

  function standsAt(actor, spot, connected) {
    const { x, y } = localTile({ x: spot.x, y: spot.y + actor.feet.belowCenter });
    return fitsAt(actor, spot) && connected.has(tileKey(room.model, x, y));
  }

  function landingSpot(actor, target) {
    const connected = connectedTiles(room.model, actor.movementMode);
    const steps = Math.ceil(Math.hypot(target.x - actor.x, target.y - actor.y) / LANDING_STEP);
    for (let step = steps; step > 0; step -= 1) {
      const ratio = step / steps;
      const spot = {
        x: actor.x + (target.x - actor.x) * ratio,
        y: actor.y + (target.y - actor.y) * ratio,
      };
      if (standsAt(actor, spot, connected)) return spot;
    }
    return { x: actor.x, y: actor.y };
  }

  function settle(actor) {
    if (standsAt(actor, actor, connectedTiles(room.model, actor.movementMode))) return;
    const feetTile = localTile({ x: actor.x, y: actor.feetY() });
    const tile = nearestWalkable(room.model, feetTile, actor.movementMode);
    const center = room.toWorld(centerOf(room.model, tile));
    actor.teleport({ x: center.x, y: center.y - actor.feet.belowCenter });
  }

  function isInOuterWall({ left, right, top, bottom }) {
    const xs = [left + EDGE_TOLERANCE, right - EDGE_TOLERANCE];
    const ys = [top + EDGE_TOLERANCE, bottom - EDGE_TOLERANCE];
    return xs
      .flatMap((x) => ys.map((y) => localTile({ x, y })))
      .some(({ x, y }) => isPerimeter(room.model, x, y) && !isWalkable(room.model, x, y));
  }

  function pullInside(body) {
    const { interior } = room.model.rules;
    const { tileSize } = room.model;
    const start = room.toWorld({ x: interior.left * tileSize, y: interior.top * tileSize });
    const end = room.toWorld({
      x: (interior.right + 1) * tileSize,
      y: (interior.bottom + 1) * tileSize,
    });
    body.position.x = Phaser.Math.Clamp(body.position.x, start.x, end.x - body.width);
    body.position.y = Phaser.Math.Clamp(body.position.y, start.y, end.y - body.height);
    body.updateCenter();
  }

  function contain(actor) {
    const { body } = actor;
    if (isInOuterWall(body)) pullInside(body);
    const { x, y } = localTile(body.center);
    if (!isWalkable(room.model, x, y, actor.movementMode)) settle(actor);
  }

  return {
    landingSpot,
    settle,
    contain,
    tileAt: localTile,
    attackStopAt,
    breakAt,
    isInsideWall,
    clipLine,
    hasClearShot: (from, to, rule) =>
      hasLineOfSight(room.model, room.toLocal(from), room.toLocal(to), rule),
    hasWalkingLine: walksTo,
    canWalkTo(from, to) {
      const { x, y } = localTile(to);
      return isWalkable(room.model, x, y) && walksTo(from, to);
    },
  };
}
