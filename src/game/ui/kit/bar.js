import Phaser from 'phaser';
import { DURATIONS, FILLS } from '../theme.js';

const BORDER_WIDTH = 1;
const BAR_EASE = 'Cubic.easeOut';

export function createBar(scene, { x, y, width, height, fill = FILLS.accent, depth = 0 }) {
  const track = scene.add
    .rectangle(x, y, width, height, FILLS.barTrack)
    .setOrigin(0)
    .setStrokeStyle(BORDER_WIDTH, FILLS.border)
    .setDepth(depth);
  const level = scene.add.rectangle(x, y, width, height, fill).setOrigin(0).setDepth(depth);
  level.scaleX = 0;

  function setValue(ratio, { animate = false } = {}) {
    const target = Phaser.Math.Clamp(ratio, 0, 1);
    scene.tweens.killTweensOf(level);
    if (!animate) {
      level.scaleX = target;
      return;
    }
    scene.tweens.add({
      targets: level,
      scaleX: target,
      duration: DURATIONS.barFill,
      ease: BAR_EASE,
    });
  }

  return { setValue, parts: [track, level] };
}
