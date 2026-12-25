import Phaser from 'phaser';
import { COLORS, TEXT_STYLES } from './style.js';

const CENTERED = [0.5, 0.5];

export function createButton(scene, config) {
  const { x, y, label, onPress, style = TEXT_STYLES.body, origin = CENTERED } = config;
  const text = scene.add
    .text(x, y, label, style)
    .setOrigin(...origin)
    .setInteractive({ useHandCursor: true });

  function setHighlighted(highlighted) {
    text.setColor(highlighted ? COLORS.highlight : style.color);
  }

  const onOver = config.onOver ?? (() => setHighlighted(true));
  const onOut = config.onOut ?? (() => setHighlighted(false));
  text.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, onPress);
  text.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, onOver);
  text.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, onOut);

  return {
    object: text,
    setHighlighted,
    setLabel: (newLabel) => text.setText(newLabel),
    width: () => text.width,
  };
}
