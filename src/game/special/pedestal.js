import { floatForever } from '../run/itemDrop.js';
import { DURATIONS, FILLS } from '../ui/theme.js';
import { ROOM_DEPTHS } from '../rooms/obstacleArt.js';

const TOP = { width: 22, height: 9 };
const COLUMN = { width: 18, height: 6 };
const BASE = { width: 24, height: 3 };
const ITEM_RISE = 9;
const RIM_WIDTH = 1;

function drawStone(scene, { x, y }, rimColor) {
  const { top, side, base } = FILLS.pedestal;
  return scene.add
    .graphics({ x, y })
    .setDepth(ROOM_DEPTHS.walls + 1)
    .fillStyle(base)
    .fillRect(-BASE.width / 2, COLUMN.height, BASE.width, BASE.height)
    .fillStyle(side)
    .fillRect(-COLUMN.width / 2, 0, COLUMN.width, COLUMN.height)
    .fillStyle(top)
    .fillEllipse(0, 0, TOP.width, TOP.height)
    .lineStyle(RIM_WIDTH, rimColor)
    .strokeEllipse(0, 0, TOP.width, TOP.height);
}

export function createPedestal(scene, { spot, look, scale }) {
  const stone = drawStone(scene, spot, look.color);
  const image = scene.add
    .image(spot.x, spot.y - ITEM_RISE, look.textureKey)
    .setScale(scale)
    .setDepth(spot.y);
  floatForever(scene, image);

  function clear() {
    scene.tweens.killTweensOf(image);
    scene.tweens.add({
      targets: [stone, image],
      alpha: 0,
      duration: DURATIONS.slow,
      onComplete: () => [stone, image].forEach((part) => part.destroy()),
    });
  }

  return { x: spot.x, y: spot.y, clear };
}
