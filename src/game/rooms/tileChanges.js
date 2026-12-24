import { EMPTY_PIECE } from '../../core/rooms/tiles.js';

export function applyPieces(layer, tileset, changes) {
  for (const { x, y, piece } of changes) {
    if (piece === EMPTY_PIECE) {
      layer.removeTileAt(x, y);
      continue;
    }
    const tile = layer.putTileAt(piece + tileset.firstgid, x, y);
    tile.properties = { ...tileset.getTileProperties(tile.index) };
    tile.setCollision(tile.properties.collides === true);
  }
}
