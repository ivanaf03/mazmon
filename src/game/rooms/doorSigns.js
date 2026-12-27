import { drawMapIcons, mapIconsOf } from '../ui/mapRoom.js';
import { DURATIONS, FILLS } from '../ui/theme.js';
import { doorCenter } from './doors.js';
import { ROOM_DEPTHS } from './obstacleArt.js';

const SIGN = { width: 20, height: 16, pixel: 2 };
const SIGN_DEPTH = ROOM_DEPTHS.walls + 2;

function drawSign(graphics, center, icon) {
  const box = {
    x: Math.round(center.x - SIGN.width / 2),
    y: Math.round(center.y - SIGN.height / 2),
    width: SIGN.width,
    height: SIGN.height,
  };
  graphics
    .fillStyle(FILLS.plate.color, FILLS.plate.alpha)
    .fillRect(box.x, box.y, box.width, box.height);
  drawMapIcons(graphics, [icon], { ...box, pixel: SIGN.pixel });
}

export function showDoorSigns(scene, { room, layout, previews }) {
  const graphics = scene.add.graphics().setDepth(SIGN_DEPTH);
  previews.forEach(({ side, cell }) => {
    const [icon] = mapIconsOf(cell);
    if (icon) drawSign(graphics, doorCenter(room, layout.doors[side].tiles), icon);
  });
  scene.tweens.add({
    targets: graphics,
    alpha: { from: 0, to: 1 },
    duration: DURATIONS.medium,
  });
  return graphics;
}
