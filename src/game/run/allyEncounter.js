import Phaser from 'phaser';
import { distanceBetween } from '../../core/combat/geometry.js';
import { animationKey, resolveAction } from '../actors/animations.js';
import { spriteDataFor, textureKeyFor } from '../assets/pokemonSprites.js';
import { centerPosition } from '../rooms/placement.js';
import { TEXT_STYLES } from '../ui/style.js';

const IDLE_ROW = 0;
const AURA = { width: 22, height: 8, alpha: 0.45 };
const GLOW = { radius: 12, scale: 3 };
const PROMPT = { offsetY: 22, depth: 1100 };
const ENTRANCE_EASE = 'Back.easeOut';
const LEAVE_MS = 250;

function playIdle(scene, sprite, textureKey) {
  const action = resolveAction(spriteDataFor(scene, textureKey), 'idle');
  sprite.play(animationKey(textureKey, action, IDLE_ROW));
}

function burst(scene, position, entrance) {
  const glow = scene.add
    .circle(position.x, position.y, GLOW.radius, entrance.color)
    .setDepth(position.y - 1);
  scene.tweens.add({
    targets: glow,
    scale: GLOW.scale,
    alpha: 0,
    duration: entrance.durationMs,
    onComplete: () => glow.destroy(),
  });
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
  const { room, pokemon, entrance, feet, interactDistance, promptText } = config;
  const position = centerPosition(room, feet);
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
    .text(position.x, position.y - PROMPT.offsetY, promptText, TEXT_STYLES.chip)
    .setOrigin(0.5, 1)
    .setDepth(PROMPT.depth)
    .setVisible(false);
  let present = false;

  function appear(animated) {
    present = true;
    playIdle(scene, sprite, textureKey);
    sprite.setVisible(true);
    aura.setVisible(true);
    if (!animated) return;
    burst(scene, position, entrance);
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
    appear,
    isNear,
    leave,
    update: (actor) => prompt.setVisible(isNear(actor)),
  };
}
