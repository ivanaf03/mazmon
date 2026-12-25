import { centerOf } from '../../core/rooms/tiles.js';
import { AMBIENT_LOOPS, FILLS } from '../ui/theme.js';
import { ROOM_DEPTHS } from './obstacleArt.js';

const GLOW = { alpha: 0.55, dimAlpha: 0.15, heightRatio: 1.5 };
const GLOW_DEPTH = ROOM_DEPTHS.walls + 1;
const PULSE_EASE = 'Sine.easeInOut';

function doorCenter(room, tiles) {
  const points = tiles.map((tile) => room.toWorld(centerOf(room.model, tile)));
  const sum = points.reduce((total, point) => ({ x: total.x + point.x, y: total.y + point.y }));
  return { x: sum.x / points.length, y: sum.y / points.length };
}

function markDoor(scene, room, tiles) {
  const size = room.model.tileSize;
  const center = doorCenter(room, tiles);
  const glow = scene.add
    .ellipse(center.x, center.y, size * tiles.length, size * GLOW.heightRatio, FILLS.finaleDoor)
    .setAlpha(GLOW.alpha)
    .setDepth(GLOW_DEPTH);
  scene.tweens.add({
    targets: glow,
    alpha: GLOW.dimAlpha,
    duration: AMBIENT_LOOPS.finaleDoorPulse,
    ease: PULSE_EASE,
    yoyo: true,
    repeat: -1,
  });
}

export function markFinaleDoors(scene, { room, layout, sides }) {
  sides.forEach((side) => markDoor(scene, room, layout.doors[side].tiles));
}
