import Phaser from 'phaser';
import { ERUPTION_TEXTURE, eruptionBurst, eruptionLoop } from '../assets/attackArt.js';
import { ERUPTION, ERUPTION_SHAPES } from '../attacks/art/elementGeometry.js';
import { spotsIn } from './areaSpots.js';

const CENTERED = 0.5;
const BASE_ORIGIN = ERUPTION.baseY / ERUPTION.cell.height;

function release(sprite) {
  sprite.stop();
  sprite.setActive(false).setVisible(false);
}

function createEruption(scene) {
  const sprite = scene.add
    .sprite(0, 0, ERUPTION_TEXTURE)
    .setOrigin(CENTERED, BASE_ORIGIN)
    .setActive(false)
    .setVisible(false);
  return sprite.on(Phaser.Animations.Events.ANIMATION_COMPLETE, () => release(sprite));
}

export function createEruptions(scene, { pool, spacing, margin, perArea }) {
  const sprites = Array.from({ length: pool }, () => createEruption(scene));

  function plant({ x, y }, animation) {
    const sprite = sprites.find((candidate) => !candidate.active);
    if (!sprite) return null;
    const base = Math.round(y);
    sprite.setPosition(Math.round(x), base).setDepth(base).setActive(true).setVisible(true);
    return sprite.play(animation);
  }

  function sow(area, animation) {
    return spotsIn(area, { spacing, margin, perArea })
      .map((point) => plant(point, animation))
      .filter(Boolean);
  }

  return {
    covers: (type, { kind }) => ERUPTION_SHAPES[type]?.includes(kind) ?? false,
    burst: (type, area) => sow(area, eruptionBurst(type)),
    hold(type, area) {
      const held = sow(area, eruptionLoop(type));
      return { release: () => held.forEach(release) };
    },
  };
}
