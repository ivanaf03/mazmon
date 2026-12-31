import { environmentTones } from './environmentTones.js';
import { bakeFloor } from './floorArt.js';
import { ROOM_DEPTHS, createObstacleArt } from './obstacleArt.js';
import { readTilesetPixels } from './tilesetPixels.js';

const FLOOR_LAYER = 'floor';

export function dressRoom(scene, { room, layers, layout, textureKey, art }) {
  const pixels = readTilesetPixels(scene, textureKey, layout.tileSize);
  const tones = environmentTones(pixels, layout.backdropPieces);
  const floorKey = bakeFloor(scene, { model: room.model, layout, pixels, tones, art });
  const topLeft = room.toWorld({ x: 0, y: 0 });
  scene.add.image(topLeft.x, topLeft.y, floorKey).setOrigin(0).setDepth(ROOM_DEPTHS.floor);
  layers[FLOOR_LAYER].setVisible(false);
  layers[layout.breakableLayer].setVisible(false);
  layers[layout.outerLayer].setDepth(ROOM_DEPTHS.walls);
  createObstacleArt(scene, { room, layout, textureKey, art });
  return { tones, covers: [] };
}
