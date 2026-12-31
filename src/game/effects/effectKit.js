import Phaser from 'phaser';
import { pointAt } from '../../core/combat/geometry.js';
import { DEPTHS, EFFECT_LIGHT, FEEDBACK_COLORS } from '../ui/theme.js';

const FULL_TURN = Math.PI * 2;
const EFFECT_DEPTH = DEPTHS.effects;
const LOW_DEPTH = DEPTHS.lowEffects;
const SETTINGS_KEY = 'settings';
const HALF = 2;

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

function createPrimitives(scene, { config, roll }) {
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

  function dot(position, { color, size = 1, depth = EFFECT_DEPTH, alpha = 1 }) {
    const item = nextDot();
    if (!item) return null;
    return item
      .setPosition(Math.round(position.x), Math.round(position.y))
      .setSize(pixel * size, pixel * size)
      .setFillStyle(color)
      .setAlpha(alpha)
      .setDepth(depth);
  }

  function ring(position, { color, radius, alpha }) {
    const item = nextRing();
    if (!item) return null;
    return item
      .setPosition(position.x, position.y)
      .setRadius(radius)
      .setFillStyle(color)
      .setAlpha(alpha)
      .setDepth(EFFECT_DEPTH);
  }

  return { animate, dot, ring, roll };
}

const PIXEL_TEXTURE = 'effect-pixel';
const DUST_ALPHA = [0, 0.5, 0];
const STILL_AIR = Object.freeze({ x: 0, y: 0 });

function ensurePixelTexture(scene, size) {
  if (scene.textures.exists(PIXEL_TEXTURE)) return;
  const graphics = scene.make.graphics({}, false);
  graphics.fillStyle(EFFECT_LIGHT.highlight).fillRect(0, 0, size, size);
  graphics.generateTexture(PIXEL_TEXTURE, size, size);
  graphics.destroy();
}

function createDust(scene, { reduced }) {
  return (area, { color, count, speed, lifeMs, wind = STILL_AIR, depth = LOW_DEPTH }) => {
    const total = reduced() ? Math.ceil(count / HALF) : count;
    return scene.add
      .particles(0, 0, PIXEL_TEXTURE, {
        x: { min: area.x, max: area.x + area.width },
        y: { min: area.y, max: area.y + area.height },
        speedX: { min: wind.x - speed, max: wind.x + speed },
        speedY: { min: wind.y - speed, max: wind.y + speed / HALF },
        alpha: { values: DUST_ALPHA },
        tint: color,
        lifespan: lifeMs,
        frequency: lifeMs / total,
        maxAliveParticles: total,
        advance: lifeMs,
      })
      .setDepth(depth);
  };
}

function createThreads(scene, { config, reduced }) {
  return (center, { color, count, radius, lifeMs }) => {
    const total = reduced() ? Math.ceil(count / HALF) : count;
    return scene.add.particles(center.x, center.y, PIXEL_TEXTURE, {
      emitZone: { type: 'edge', source: new Phaser.Geom.Circle(0, 0, radius), quantity: total },
      moveToX: 0,
      moveToY: 0,
      scale: { start: config.threads.size, end: 1 },
      alpha: { start: 0, end: 1 },
      tint: [color, EFFECT_LIGHT.highlight],
      lifespan: lifeMs,
      frequency: lifeMs / total,
    });
  };
}

function createEchoes(scene, { config, animate, reduced }) {
  const nextEcho = createPool(scene, config.pools.echoes, () =>
    scene.add.image(0, 0, PIXEL_TEXTURE).setTintMode(Phaser.TintModes.FILL),
  );

  return (sprite, color) => {
    if (reduced()) return;
    const echo = nextEcho();
    if (!echo) return;
    echo
      .setTexture(sprite.texture.key, sprite.frame.name)
      .setPosition(sprite.x, sprite.y)
      .setFlipX(sprite.flipX)
      .setTint(color)
      .setAlpha(config.echo.alpha)
      .setDepth(sprite.depth - 1);
    animate(echo, { alpha: 0 }, config.echo.durationMs);
  };
}

function lightOffset(point) {
  return { x: point.x + EFFECT_LIGHT.offset.x, y: point.y + EFFECT_LIGHT.offset.y };
}

export function createEffectKit(scene, { config, roll }) {
  ensurePixelTexture(scene, config.pixelSize);
  const { animate, dot, ring } = createPrimitives(scene, { config, roll });
  const reduced = () => scene.registry.get(SETTINGS_KEY)?.reducedEffects === true;

  function puff(position, { color, low = false }) {
    if (reduced()) return;
    const style = config.puff;
    const item = dot(position, {
      color,
      size: style.size,
      depth: low ? LOW_DEPTH : EFFECT_DEPTH,
      alpha: style.alpha,
    });
    if (!item) return;
    const drift = (roll() - 0.5) * style.drift;
    const end = { y: item.y - style.rise, x: item.x + drift, alpha: 0, scale: style.grow };
    animate(item, end, style.durationMs);
  }

  function trail(position, color) {
    if (reduced()) return;
    const item = dot(position, { color, size: config.trail.size, alpha: config.trail.alpha });
    if (item) animate(item, { alpha: 0, scale: 0 }, config.trail.durationMs);
  }

  function flash(position, { color, radius }) {
    const alpha = reduced() ? config.flash.alpha / HALF : config.flash.alpha;
    const item = ring(position, { color, radius, alpha });
    if (item) animate(item, { alpha: 0, scale: config.flash.grow }, config.flash.durationMs);
  }

  function burst(position, { color, count, distance = config.burst.distance }) {
    const total = reduced() ? Math.ceil(count / HALF) : count;
    const offset = roll() * FULL_TURN;
    for (let index = 0; index < total; index += 1) {
      const angle = offset + (FULL_TURN * index) / total;
      const item = dot(position, { color: index % 2 === 0 ? color : EFFECT_LIGHT.highlight });
      if (!item) return;
      const end = lightOffset(
        pointAt(position, angle, distance * (1 - roll() * config.burst.spread)),
      );
      animate(item, { ...end, alpha: 0 }, config.burst.durationMs);
    }
  }

  function rise(position, color) {
    const { rise: style } = config;
    for (let index = 0; index < style.count; index += 1) {
      const start = { x: position.x + (roll() - 0.5) * style.spread, y: position.y };
      const item = dot(start, { color, size: style.size });
      if (item) animate(item, { y: start.y - style.height, alpha: 0 }, style.durationMs);
    }
  }

  return {
    puff,
    trail,
    flash,
    burst,
    echo: createEchoes(scene, { config, animate, reduced }),
    dust: createDust(scene, { reduced }),
    threads: createThreads(scene, { config, reduced }),
    isReduced: reduced,
    hit: (position, color) => burst(position, { color, count: config.burst.count }),
    defeat(position, color) {
      flash(position, { color, radius: config.defeat.radius });
      burst(position, { color, count: config.defeat.count, distance: config.defeat.distance });
    },
    heal: (position) => rise(position, FEEDBACK_COLORS.heal),
    status: (position, color) => burst(position, { color, count: config.burst.fizzle }),
    door: (positions, color) => positions.forEach((position) => puff(position, { color })),
    reward(position, color) {
      flash(position, { color, radius: config.reward.radius });
      rise(position, color);
    },
  };
}
