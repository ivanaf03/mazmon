import { pointAt } from '../../core/combat/geometry.js';
import { EFFECT_LIGHT } from '../ui/theme.js';

const FULL_TURN = Math.PI * 2;
const EFFECT_DEPTH = 1050;
const LOW_DEPTH = -15;

function createPool(scene, size, factory) {
  const items = Array.from({ length: size }, () => factory().setVisible(false).setActive(false));
  return () => {
    const item = items.find((candidate) => !candidate.active);
    return item ? item.setActive(true).setVisible(true).setAlpha(1).setScale(1) : null;
  };
}

function release(item) {
  item.setActive(false).setVisible(false);
}

export function createEffectKit(scene, { config, roll }) {
  const pixel = config.pixelSize;
  const nextDot = createPool(scene, config.pools.dots, () =>
    scene.add.rectangle(0, 0, pixel, pixel, EFFECT_LIGHT.highlight),
  );
  const nextRing = createPool(scene, config.pools.rings, () =>
    scene.add.circle(0, 0, 1, EFFECT_LIGHT.highlight),
  );

  function animate(item, properties, durationMs) {
    scene.tweens.add({
      targets: item,
      ...properties,
      duration: durationMs,
      ease: 'Quad.easeOut',
      onComplete: () => release(item),
    });
  }

  function dot(position, { color, size = 1, depth = EFFECT_DEPTH }) {
    const item = nextDot();
    if (!item) return null;
    return item
      .setPosition(Math.round(position.x), Math.round(position.y))
      .setSize(pixel * size, pixel * size)
      .setFillStyle(color)
      .setDepth(depth);
  }

  function puff(position, { color, low = false }) {
    const { puff: style } = config;
    const item = dot(position, { color, size: style.size, depth: low ? LOW_DEPTH : EFFECT_DEPTH });
    if (!item) return;
    const drift = (roll() - 0.5) * style.drift;
    animate(
      item,
      { y: item.y - style.rise, x: item.x + drift, alpha: 0, scale: style.grow },
      style.durationMs,
    );
  }

  function trail(position, color) {
    const item = dot(position, { color, size: config.trail.size });
    if (item) animate(item, { alpha: 0, scale: 0 }, config.trail.durationMs);
  }

  function flash(position, { color, radius }) {
    const item = nextRing();
    if (!item) return;
    item
      .setPosition(position.x, position.y)
      .setRadius(radius)
      .setFillStyle(color)
      .setDepth(EFFECT_DEPTH);
    item.setAlpha(config.flash.alpha);
    animate(item, { alpha: 0, scale: config.flash.grow }, config.flash.durationMs);
  }

  function burst(position, { color, count }) {
    const { burst: style } = config;
    const offset = roll() * FULL_TURN;
    for (let index = 0; index < count; index += 1) {
      const angle = offset + (FULL_TURN * index) / count;
      const item = dot(position, { color: index % 2 === 0 ? color : EFFECT_LIGHT.highlight });
      if (!item) return;
      const end = pointAt(position, angle, style.distance * (1 - roll() * style.spread));
      animate(
        item,
        { x: end.x + EFFECT_LIGHT.offset.x, y: end.y + EFFECT_LIGHT.offset.y, alpha: 0 },
        style.durationMs,
      );
    }
  }

  return { puff, trail, flash, burst };
}
