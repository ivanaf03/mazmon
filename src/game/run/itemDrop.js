import { distanceBetween, pointAt } from '../../core/combat/geometry.js';
import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { ROOM_DEPTHS } from '../rooms/obstacleArt.js';
import { centerPosition } from '../rooms/placement.js';
import { showNotice } from '../ui/notice.js';
import { AMBIENT_LOOPS, DURATIONS } from '../ui/theme.js';

const FULL_TURN = Math.PI * 2;
const DIRECTIONS = 8;
const FLOAT_HEIGHT = 3;
const GLOW = { drop: 8, width: 18, height: 7, alpha: 0.55 };
const APPEAR_EASE = 'Back.easeOut';
const FLOAT_EASE = 'Sine.easeInOut';

function spotBeside(center, { terrain, feet, distance, firstAngle }) {
  const from = { x: center.x, y: center.y + feet.belowCenter };
  const angles = Array.from(
    { length: DIRECTIONS },
    (_, index) => firstAngle + (FULL_TURN * index) / DIRECTIONS,
  );
  const free = angles.find((angle) => terrain.hasWalkingLine(from, pointAt(from, angle, distance)));
  return free === undefined ? center : pointAt(center, free, distance);
}

export function floatForever(scene, sprite) {
  scene.tweens.add({
    targets: sprite,
    y: sprite.y - FLOAT_HEIGHT,
    duration: AMBIENT_LOOPS.titleFloat / 2,
    ease: FLOAT_EASE,
    yoyo: true,
    repeat: -1,
  });
}

function addGlow(scene, { x, y }, color) {
  return scene.add
    .ellipse(x, y + GLOW.drop, GLOW.width, GLOW.height, color, GLOW.alpha)
    .setDepth(ROOM_DEPTHS.walls + 1);
}

export function createItemDrop(scene, context, { firstAngle, pending, take }) {
  const { balance, room, terrain, effects, audio } = context;
  const { scale, distance, pickupDistance } = balance.itemDrop;
  let sprite = null;
  let glow = null;
  let armed = false;

  function show(animated) {
    const item = pending();
    if (item === null || sprite) return;
    const { feet } = balance.actor;
    const spot = spotBeside(centerPosition(room, feet), { terrain, feet, distance, firstAngle });
    sprite = scene.add.image(spot.x, spot.y, item.textureKey).setScale(scale).setDepth(spot.y);
    glow = item.glow === null ? null : addGlow(scene, spot, item.glow);
    if (!animated) {
      armed = true;
      floatForever(scene, sprite);
      return;
    }
    effects.reward(spot, item.color);
    scene.tweens.add({
      targets: sprite,
      scale: { from: 0, to: scale },
      duration: DURATIONS.slow,
      ease: APPEAR_EASE,
      onComplete: () => {
        armed = true;
        floatForever(scene, sprite);
      },
    });
  }

  function pickUp() {
    const { color, notice } = pending();
    const spot = { x: sprite.x, y: sprite.y };
    take();
    armed = false;
    scene.tweens.killTweensOf(sprite);
    sprite.destroy();
    glow?.destroy();
    sprite = null;
    effects.reward(spot, color);
    audio.play(SOUND_EVENTS.itemFound);
    showNotice(scene, notice);
  }

  show(false);
  return {
    onCleared: () => show(true),
    update(actor) {
      if (armed && distanceBetween(actor, sprite) <= pickupDistance) pickUp();
    },
  };
}
