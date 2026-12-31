import Phaser from 'phaser';
import { DURATIONS, FILLS } from '../theme.js';

const BORDER_WIDTH = 1;
const SHINE = { height: 1, alpha: 0.35 };
const BAR_EASE = 'Cubic.easeOut';

export function createBar(scene, { x, y, width, height, fill = FILLS.accent, depth = 0 }) {
  const track = scene.add
    .rectangle(x, y, width, height, FILLS.barTrack)
    .setOrigin(0)
    .setStrokeStyle(BORDER_WIDTH, FILLS.border)
    .setDepth(depth);
  const level = scene.add.rectangle(x, y, width, height, fill).setOrigin(0).setDepth(depth);
  const shine = scene.add
    .rectangle(x, y, width, SHINE.height, FILLS.placeholder, SHINE.alpha)
    .setOrigin(0)
    .setDepth(depth);
  const filling = [level, shine];
  const fillTo = (ratio) => filling.forEach((part) => part.setScale(ratio, 1));
  fillTo(0);

  function setValue(ratio, { animate = false } = {}) {
    const target = Phaser.Math.Clamp(ratio, 0, 1);
    scene.tweens.killTweensOf(filling);
    if (!animate) {
      fillTo(target);
      return;
    }
    scene.tweens.add({
      targets: filling,
      scaleX: target,
      duration: DURATIONS.barFill,
      ease: BAR_EASE,
    });
  }

  return { setValue, parts: [track, ...filling] };
}
