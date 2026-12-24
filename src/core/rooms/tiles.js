export const EMPTY_PIECE = -1;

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

export function isWalkable(room, x, y) {
  if (!isInside(room, x, y)) return false;
  return room.rules.tileLayers.every((layer) => !isSolid(room, layer, x, y));
}

export function stopsAttack(room, x, y, rule) {
  if (!isInside(room, x, y)) return true;
  const { attackLayers, outerLayer } = room.rules;
  return attackLayers.some(
    (layer) => isSolid(room, layer, x, y) && (layer === outerLayer || rule !== 'pass'),
  );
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
