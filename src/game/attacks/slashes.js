import Phaser from 'phaser';
import { SLASH_TEXTURE, slashAnimation } from '../assets/attackArt.js';
import { DEPTHS } from '../ui/theme.js';
import { SLASH } from './art/slashGeometry.js';
import { turnOf } from './art/turns.js';

function createSlash(scene) {
  const slash = scene.add
    .sprite(0, 0, SLASH_TEXTURE)
    .setDepth(DEPTHS.projectiles)
    .setActive(false)
    .setVisible(false);
  return slash.on(Phaser.Animations.Events.ANIMATION_COMPLETE, () =>
    slash.setActive(false).setVisible(false),
  );
}

export function createSlashes(scene, size) {
  const slashes = Array.from({ length: size }, () => createSlash(scene));

  return {
    show({ origin, angle, range }) {
      const slash = slashes.find((candidate) => !candidate.active);
      if (!slash) return;
      const { turn, flipX, flipY } = turnOf(angle);
      slash
        .setActive(true)
        .setVisible(true)
        .setPosition(origin.x, origin.y)
        .setScale(range / SLASH.radius)
        .setFlip(flipX, flipY)
        .play(slashAnimation(turn));
    },
  };
}
