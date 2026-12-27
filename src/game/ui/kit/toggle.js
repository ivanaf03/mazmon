import Phaser from 'phaser';
import { SOUND_EVENTS } from '../../audio/soundEvents.js';
import { COLORS, FILLS, SPACING, TEXT_STYLES } from '../theme.js';
import { onClick } from './click.js';

const AUDIO_KEY = 'audio';
const TRACK = { width: 20, height: 8 };
const KNOB = { width: 8, height: 8 };
const BORDER_WIDTH = 1;
const HIT_WIDTH = 60;
const MIDDLE_LEFT = [0, 0.5];

export function createToggle(scene, { x, y, height, labels, isOn, onToggle, onHover }) {
  const track = scene.add
    .rectangle(x, y, TRACK.width, TRACK.height)
    .setOrigin(...MIDDLE_LEFT)
    .setStrokeStyle(BORDER_WIDTH, FILLS.frame);
  const knob = scene.add
    .rectangle(x, y, KNOB.width, KNOB.height, FILLS.silk)
    .setOrigin(...MIDDLE_LEFT);
  const label = scene.add
    .text(x + TRACK.width + SPACING.medium, y, '', TEXT_STYLES.body)
    .setOrigin(...MIDDLE_LEFT);
  const hitArea = scene.add
    .rectangle(x, y, HIT_WIDTH, height)
    .setOrigin(...MIDDLE_LEFT)
    .setInteractive({ useHandCursor: true });

  function refresh() {
    const on = isOn();
    track.setFillStyle(on ? FILLS.accent : FILLS.barTrack);
    knob.setX(on ? x + TRACK.width - KNOB.width : x);
    label.setText(on ? labels.on : labels.off).setColor(on ? COLORS.highlight : COLORS.muted);
  }

  function press() {
    onToggle();
    refresh();
    scene.registry.get(AUDIO_KEY)?.play(SOUND_EVENTS.switch);
  }

  onClick(hitArea, press);
  hitArea.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, () => onHover?.());
  refresh();

  return { press, refresh };
}
