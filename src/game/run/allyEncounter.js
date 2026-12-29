import Phaser from 'phaser';
import { distanceBetween } from '../../core/combat/geometry.js';
import { animationKey, resolveAction } from '../actors/animations.js';
import { spriteDataFor, textureKeyFor } from '../assets/pokemonSprites.js';
import { centerPosition } from '../rooms/placement.js';
import { DEPTHS, DURATIONS, TEXT_STYLES } from '../ui/theme.js';

const IDLE_ROW = 0;
const AURA = { width: 22, height: 8, alpha: 0.45 };
const PROMPT_GAP = 6;
const ENTRANCE_EASE = 'Back.easeOut';
const LEAVE_MS = DURATIONS.medium;

function playIdle(scene, sprite, textureKey) {
  const action = resolveAction(spriteDataFor(scene, textureKey), 'idle');
  sprite.play(animationKey(textureKey, action, IDLE_ROW));
}

function revealSprite(scene, sprite, entrance) {
  sprite.setTint(entrance.color).setTintMode(Phaser.TintModes.FILL).setAlpha(0).setScale(0);
  scene.tweens.add({
    targets: sprite,
    alpha: 1,
    scale: 1,
    duration: entrance.durationMs,
    ease: ENTRANCE_EASE,
    onComplete: () => sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY),
  });
}

export function createAllyEncounter(scene, config) {
  const { room, pokemon, entrance, feet, interactDistance } = config;
  const position = config.position ?? centerPosition(room, feet);
  const textureKey = textureKeyFor(pokemon.id);
  const aura = scene.add
    .ellipse(
      position.x,
      position.y + feet.belowCenter,
      AURA.width,
      AURA.height,
      entrance.color,
      AURA.alpha,
    )
    .setDepth(position.y - 1)
    .setVisible(false);
  const sprite = scene.add
    .sprite(position.x, position.y, textureKey)
    .setDepth(position.y)
    .setVisible(false);
  const prompt = scene.add
    .text(position.x, position.y + feet.belowCenter + PROMPT_GAP, '', {
      ...TEXT_STYLES.plate,
      align: 'center',
    })
    .setOrigin(0.5, 0)
    .setDepth(DEPTHS.interface)
    .setVisible(false);
  let present = false;
  let { describe } = config;

  function appear(animated) {
    present = true;
    playIdle(scene, sprite, textureKey);
    sprite.setVisible(true);
    aura.setVisible(true);
    if (!animated) return;
    config.effects.reward(position, entrance.color);
    revealSprite(scene, sprite, entrance);
  }

  function isNear(actor) {
    return present && distanceBetween(actor, sprite) <= interactDistance;
  }

  function leave() {
    present = false;
    prompt.setVisible(false);
    scene.tweens.add({
      targets: [sprite, aura],
      alpha: 0,
      duration: LEAVE_MS,
      onComplete: () => {
        sprite.destroy();
        aura.destroy();
      },
    });
  }

  return {
    position,
    appear,
    isNear,
    leave,
    setPrompt(nextDescribe) {
      describe = nextDescribe;
    },
    update(actor) {
      const isVisible = isNear(actor);
      if (isVisible) prompt.setText(describe());
      prompt.setVisible(isVisible);
    },
  };
}
