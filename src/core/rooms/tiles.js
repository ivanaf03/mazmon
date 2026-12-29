import { MOVEMENT_MODES } from '../movement/movementMode.js';

export const EMPTY_PIECE = -1;
const PASS_RULE = 'pass';

export function isInside(room, x, y) {
  return x >= 0 && y >= 0 && x < room.width && y < room.height;
}

export function pieceAt(room, layer, x, y) {
  if (!isInside(room, x, y)) return EMPTY_PIECE;
  return room.layers[layer][y * room.width + x];
}

export function propertiesAt(room, layer, x, y) {
  return room.pieces[pieceAt(room, layer, x, y)] ?? {};
}

export function isSolid(room, layer, x, y) {
  return propertiesAt(room, layer, x, y).collides === true;
}

export function isPerimeter({ rules: { interior } }, x, y) {
  return x < interior.left || x > interior.right || y < interior.top || y > interior.bottom;
}

const BLOCKING_LAYERS = {
  [MOVEMENT_MODES.ground]: ({ rules }) => rules.tileLayers,
  [MOVEMENT_MODES.swim]: ({ rules }) => rules.attackLayers,
  [MOVEMENT_MODES.phase]: ({ rules }, x, y) =>
    isPerimeter({ rules }, x, y) ? rules.tileLayers : [],
};

export function isWalkable(room, x, y, mode = MOVEMENT_MODES.ground) {
  if (!isInside(room, x, y)) return false;
  return BLOCKING_LAYERS[mode](room, x, y).every((layer) => !isSolid(room, layer, x, y));
}

export function stopsAttack(room, x, y, rule) {
  if (!isInside(room, x, y)) return true;
  if (rule === PASS_RULE && !isPerimeter(room, x, y)) return false;
  return room.rules.attackLayers.some((layer) => isSolid(room, layer, x, y));
}

export function isOuterSolid(room, x, y) {
  return !isInside(room, x, y) || isSolid(room, room.rules.outerLayer, x, y);
}

export function tileOf(room, point) {
  return { x: Math.floor(point.x / room.tileSize), y: Math.floor(point.y / room.tileSize) };
}

export function centerOf(room, tile) {
  const half = room.tileSize / 2;
  return { x: tile.x * room.tileSize + half, y: tile.y * room.tileSize + half };
}

export function tileKey(room, x, y) {
  return y * room.width + x;
}

export function withPieces(room, layer, changes) {
  const pieces = [...room.layers[layer]];
  for (const { x, y, piece } of changes) pieces[tileKey(room, x, y)] = piece;
  return { ...room, layers: { ...room.layers, [layer]: pieces } };
}
