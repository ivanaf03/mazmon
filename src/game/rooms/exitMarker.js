import { spawnsNamed } from '../../core/rooms/spawns.js';
import { centerOf } from '../../core/rooms/tiles.js';
import { FILLS } from '../ui/style.js';

const BORDER_WIDTH = 2;

export function placeExit(scene, room, layout) {
  const [spawn] = spawnsNamed(room.model.spawns, layout.spawnNames.exit);
  const tile = { x: spawn.tileX, y: spawn.tileY };
  const center = room.toWorld(centerOf(room.model, tile));
  const size = room.model.tileSize;
  const marker = scene.add
    .rectangle(center.x, center.y, size, size, FILLS.exit)
    .setStrokeStyle(BORDER_WIDTH, FILLS.selection)
    .setVisible(false);
  return { tile, show: () => marker.setVisible(true) };
}
