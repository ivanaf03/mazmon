import { EMPTY_PIECE, propertiesAt, tileKey } from './tiles.js';

function anchorOf(room, layer, tile) {
  const { anchorX = 0, anchorY = 0 } = propertiesAt(room, layer, tile.x, tile.y);
  return { x: tile.x + anchorX, y: tile.y + anchorY };
}

function largestReach(room) {
  return Math.max(
    0,
    ...Object.values(room.pieces).flatMap(({ anchorX = 0, anchorY = 0 }) => [-anchorX, -anchorY]),
  );
}

function partsOf(room, layer, anchor) {
  const reach = largestReach(room);
  const parts = [];
  for (let y = anchor.y; y <= anchor.y + reach; y += 1) {
    for (let x = anchor.x; x <= anchor.x + reach; x += 1) {
      if (!propertiesAt(room, layer, x, y).breakable) continue;
      const partAnchor = anchorOf(room, layer, { x, y });
      if (partAnchor.x === anchor.x && partAnchor.y === anchor.y) parts.push({ x, y });
    }
  }
  return parts;
}

export function isBreakable(room, x, y) {
  return propertiesAt(room, room.rules.breakableLayer, x, y).breakable === true;
}

export function obstacleRemoval(room, x, y) {
  if (!isBreakable(room, x, y)) return [];
  const layer = room.rules.breakableLayer;
  const anchor = anchorOf(room, layer, { x, y });
  return partsOf(room, layer, anchor).map((part) => ({ ...part, piece: EMPTY_PIECE }));
}

export function removalKeys(room, removal) {
  return removal.map(({ x, y }) => tileKey(room, x, y));
}

export function removalFromKeys(room, keys) {
  return keys.map((key) => ({
    x: key % room.width,
    y: Math.floor(key / room.width),
    piece: EMPTY_PIECE,
  }));
}
