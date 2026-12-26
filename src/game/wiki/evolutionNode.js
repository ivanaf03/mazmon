import Phaser from 'phaser';
import { animationKey } from '../actors/animations.js';
import { spriteDataFor, textureKeyFor } from '../assets/pokemonSprites.js';
import { FILLS, SPACING, TEXT_STYLES } from '../ui/theme.js';

const LINE = { normal: 1, focused: 2 };
const IDLE = { action: 'idle', row: 0 };
const EMPTY_TEXTURE = '__DEFAULT';

function addSilhouette(scene, { pokemon, x, y, size }) {
  const textureKey = textureKeyFor(pokemon.id);
  const { idle } = spriteDataFor(scene, textureKey).animations;
  const fit = Math.min(1, size / Math.max(idle.frameWidth, idle.frameHeight));
  scene.add
    .sprite(x, y, textureKey)
    .play(animationKey(textureKey, IDLE.action, IDLE.row))
    .setScale(fit)
    .setTint(FILLS.unknownType)
    .setTintMode(Phaser.TintModes.FILL);
}

function addPortrait(scene, { pokemon, x, y, size, portraits }) {
  const image = scene.add.image(x, y, EMPTY_TEXTURE).setVisible(false);
  portraits.request(pokemon, (textureKey) => {
    if (image.active) image.setTexture(textureKey).setDisplaySize(size, size).setVisible(true);
  });
}

function addName(scene, { x, y, size, name, beside, style }) {
  const position = beside
    ? { x: x + size / 2 + SPACING.small, y, origin: [0, 0.5] }
    : { x, y: y + size / 2 + SPACING.tiny, origin: [0.5, 0] };
  scene.add.text(position.x, position.y, name, style).setOrigin(...position.origin);
}

export function createEvolutionNode(scene, config) {
  const { pokemon, known, current, unknownName, x, y, size, onOpen, onFocus } = config;
  const frame = scene.add.rectangle(x, y, size + 2, size + 2, FILLS.hiddenCell);
  if (known) addPortrait(scene, config);
  else addSilhouette(scene, config);
  addName(scene, {
    ...config,
    name: known ? pokemon.name : unknownName,
    style: current ? TEXT_STYLES.accent : TEXT_STYLES.body,
  });
  const border = scene.add.rectangle(x, y, size + 2, size + 2);
  if (known) {
    frame
      .setInteractive({ useHandCursor: true })
      .on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, onFocus)
      .on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, onOpen);
  }

  return {
    pokemon,
    setFocused(focused) {
      border.setStrokeStyle(
        focused ? LINE.focused : LINE.normal,
        focused ? FILLS.selection : FILLS.border,
      );
    },
  };
}
