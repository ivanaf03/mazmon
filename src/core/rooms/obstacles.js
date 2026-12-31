import { EMPTY_PIECE, propertiesAt, tileKey } from './tiles.js';

export function isBreakable(room, x, y) {
  return propertiesAt(room, room.rules.breakableLayer, x, y).breakable === true;
}

export function obstacleRemoval(room, x, y) {
  if (!isBreakable(room, x, y)) return [];
  return [{ x, y, piece: EMPTY_PIECE }];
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
