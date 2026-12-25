import { EMPTY_PIECE, pieceAt, propertiesAt } from '../../core/rooms/tiles.js';
import { ROOM_SHADOW } from '../ui/theme.js';

export const ROOM_DEPTHS = Object.freeze({ floor: -30, shadows: -20, walls: -10 });

const FRAME_PREFIX = 'piece-';
const SOURCE_INDEX = 0;
const HALF = 2;

function frameFor(texture, piece, tileSize) {
  const name = `${FRAME_PREFIX}${piece}`;
  if (texture.has(name)) return name;
  const columns = texture.getSourceImage().width / tileSize;
  const x = (piece % columns) * tileSize;
  const y = Math.floor(piece / columns) * tileSize;
  texture.add(name, SOURCE_INDEX, x, y, tileSize, tileSize);
  return name;
}

function addShadow(scene, topLeft, { tileSize, shadow }) {
  return scene.add
    .ellipse(
      topLeft.x + tileSize / HALF + shadow.offsetX,
      topLeft.y + tileSize / HALF + shadow.offsetY,
      shadow.width,
      shadow.height,
      ROOM_SHADOW.color,
      ROOM_SHADOW.alpha,
    )
    .setDepth(ROOM_DEPTHS.shadows);
}

export function createObstacleArt(scene, { room, layout, textureKey, art }) {
  const texture = scene.textures.get(textureKey);
  const { tileSize } = room.model;
  const layer = layout.breakableLayer;
  const parts = new Map();

  function remove(key) {
    parts.get(key)?.forEach((part) => part.destroy());
    parts.delete(key);
  }

  function place(x, y) {
    const key = y * room.model.width + x;
    remove(key);
    const piece = pieceAt(room.model, layer, x, y);
    if (piece === EMPTY_PIECE || piece === layout.decorationPiece) return;
    const properties = propertiesAt(room.model, layer, x, y);
    const topLeft = room.toWorld({ x: x * tileSize, y: y * tileSize });
    const base = topLeft.y + tileSize * (1 + (properties.baseOffset ?? 0));
    const image = scene.add
      .image(topLeft.x, topLeft.y, textureKey, frameFor(texture, piece, tileSize))
      .setOrigin(0)
      .setDepth(base);
    const shadow = properties.collides
      ? [addShadow(scene, topLeft, { tileSize, shadow: art.obstacleShadow })]
      : [];
    parts.set(key, [image, ...shadow]);
  }

  for (let y = 0; y < room.model.height; y += 1) {
    for (let x = 0; x < room.model.width; x += 1) place(x, y);
  }
  room.onChange((model, layerName, changes) => {
    if (layerName === layer) changes.forEach((change) => place(change.x, change.y));
  });
}
