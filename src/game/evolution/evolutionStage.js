import Phaser from 'phaser';
import { animationKey, resolveAction } from '../actors/animations.js';
import { spriteDataFor, textureKeyFor } from '../assets/pokemonSprites.js';
import { stoneKeyFor } from '../assets/stones.js';
import { DURATIONS, EFFECT_LIGHT, FILLS, TEXT_STYLES } from '../ui/theme.js';
import { VIEW } from '../ui/viewport.js';

const CENTER = { x: VIEW.width / 2, y: VIEW.height / 2 - 12 };
const IDLE_ROW = 0;
const SPRITE_MAX_SIZE = 120;
const MAX_SCALE = 4;
const DEPTH = { halo: 1, sprite: 2, threads: 3, stone: 4, name: 5 };
const STONE = { startY: CENTER.y - 74, scale: 2, openOffset: 16 };
const HALO = { radius: 96, alpha: 0.8 };
const THREADS = { count: 60, radius: 84, lifeMs: DURATIONS.slow };
const PULSE_SCALE = 1.25;
const NAME_OFFSET_Y = 84;
const POP_EASE = 'Back.easeOut';
const SOFT_EASE = 'Sine.easeInOut';

function scaleFor({ frameWidth, frameHeight }) {
  const side = Math.max(frameWidth, frameHeight);
  return Phaser.Math.Clamp(Math.floor(SPRITE_MAX_SIZE / side), 1, MAX_SCALE);
}

function createCreature(scene) {
  const sprite = scene.add.sprite(CENTER.x, CENTER.y, '__DEFAULT').setDepth(DEPTH.sprite);
  let baseScale = 1;
  return {
    sprite,
    become(pokemonId) {
      const textureKey = textureKeyFor(pokemonId);
      const spriteData = spriteDataFor(scene, textureKey);
      const action = resolveAction(spriteData, 'idle');
      baseScale = scaleFor(spriteData.animations[action]);
      sprite.setTexture(textureKey).setScale(baseScale);
      sprite.play(animationKey(textureKey, action, IDLE_ROW));
    },
    darkenTo: (color) => sprite.setTint(color).setTintMode(Phaser.TintModes.FILL),
    brighten: () => sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY),
    pulse() {
      scene.tweens.add({
        targets: sprite,
        scale: { from: baseScale, to: baseScale * PULSE_SCALE },
        duration: DURATIONS.medium,
        ease: SOFT_EASE,
        yoyo: true,
      });
    },
    settle() {
      scene.tweens.killTweensOf(sprite);
      sprite.setScale(baseScale);
    },
  };
}

function createHalo(scene) {
  const halo = scene.add
    .graphics({ x: CENTER.x, y: STONE.startY })
    .setDepth(DEPTH.halo)
    .setScale(0);
  halo.fillRadialGradient(0, 0, 0, HALO.radius, [
    { color: FILLS.warmLight.core, alpha: HALO.alpha, offset: 0 },
    { color: FILLS.warmLight.glow, alpha: 0, offset: 1 },
  ]);
  return halo.fillCircle(0, 0, HALO.radius);
}

function createOpeningStone(scene, stoneType) {
  const half = (top) => {
    const image = scene.add
      .image(CENTER.x, STONE.startY, stoneKeyFor(stoneType))
      .setScale(STONE.scale)
      .setDepth(DEPTH.stone);
    const { width, height } = image;
    return image.setCrop(0, top ? 0 : height / 2, width, height / 2);
  };
  const halves = [half(true), half(false)];
  const fadeAway = { alpha: 0, duration: DURATIONS.slow, ease: SOFT_EASE };
  return {
    appear: () =>
      scene.tweens.add({
        targets: halves,
        scale: { from: 0, to: STONE.scale },
        duration: DURATIONS.slow,
        ease: POP_EASE,
      }),
    open: () =>
      halves.forEach((image, index) =>
        scene.tweens.add({
          targets: image,
          y: image.y + (index === 0 ? -STONE.openOffset : STONE.openOffset),
          ...fadeAway,
        }),
      ),
    destroy: () => halves.forEach((image) => image.destroy()),
  };
}

export function createEvolutionStage(scene, { fromId, toId, stoneType, color, effects }) {
  const halo = createHalo(scene);
  const creature = createCreature(scene);
  const stone = createOpeningStone(scene, stoneType);
  let threads = null;
  creature.become(fromId);

  function clearLight() {
    threads?.destroy();
    threads = null;
    stone.destroy();
    scene.tweens.killTweensOf(halo);
    halo.setVisible(false);
  }

  return {
    showStone: stone.appear,
    openStone() {
      stone.open();
      scene.tweens.add({
        targets: halo,
        scale: 1,
        y: CENTER.y,
        duration: DURATIONS.slow,
        ease: SOFT_EASE,
      });
    },
    weaveThreads() {
      threads = effects.threads(CENTER, { ...THREADS, color }).setDepth(DEPTH.threads);
      creature.darkenTo(EFFECT_LIGHT.highlight);
    },
    pulse: creature.pulse,
    transform: () => creature.become(toId),
    reveal() {
      clearLight();
      creature.settle();
      creature.become(toId);
      creature.brighten();
      effects.defeat(CENTER, color);
      effects.reward(CENTER, color);
    },
    showName(name) {
      const label = scene.add
        .text(CENTER.x, CENTER.y + NAME_OFFSET_Y, name, TEXT_STYLES.title)
        .setOrigin(0.5)
        .setDepth(DEPTH.name);
      scene.tweens.add({
        targets: label,
        scale: { from: 0, to: 1 },
        duration: DURATIONS.medium,
        ease: POP_EASE,
      });
    },
  };
}
