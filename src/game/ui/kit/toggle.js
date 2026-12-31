import Phaser from 'phaser';
import { KIT_TEXTURE } from '../../assets/kitArt.js';
import { playSound } from '../../audio/interfaceSound.js';
import { SOUND_EVENTS } from '../../audio/soundEvents.js';
import { COLORS, SPACING, TEXT_STYLES } from '../theme.js';
import { onClick } from './click.js';

const FRAMES = { on: 'switch-on', off: 'switch-off' };
const HIT_WIDTH = 60;
const MIDDLE_LEFT = [0, 0.5];

export function createToggle(scene, { x, y, height, labels, isOn, onToggle, onHover }) {
  const lever = scene.add.image(x, y, KIT_TEXTURE, FRAMES.off).setOrigin(...MIDDLE_LEFT);
  const label = scene.add
    .text(x + lever.width + SPACING.medium, y, '', TEXT_STYLES.body)
    .setOrigin(...MIDDLE_LEFT);
  const hitArea = scene.add
    .rectangle(x, y, HIT_WIDTH, height)
    .setOrigin(...MIDDLE_LEFT)
    .setInteractive({ useHandCursor: true });

  function refresh() {
    const on = isOn();
    lever.setFrame(on ? FRAMES.on : FRAMES.off);
    label.setText(on ? labels.on : labels.off).setColor(on ? COLORS.highlight : COLORS.muted);
  }

  function press() {
    onToggle();
    refresh();
    playSound(scene, SOUND_EVENTS.toggle);
  }

  onClick(hitArea, press);
  hitArea.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, () => onHover?.());
  refresh();

  return { press, refresh };
}
