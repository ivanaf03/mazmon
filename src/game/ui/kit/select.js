import Phaser from 'phaser';
import { SOUND_EVENTS } from '../../audio/soundEvents.js';
import { fitText } from '../fitText.js';
import { COLORS, FILLS, SPACING, TEXT_STYLES } from '../theme.js';
import { onClick } from './click.js';

const AUDIO_KEY = 'audio';
const BORDER_WIDTH = 1;
const ARROW = { width: 6, height: 4, inset: 5 };
const MIDDLE_LEFT = [0, 0.5];

export function createSelect(scene, { x, y, width, height, onPress, onHover }) {
  const middle = y + height / 2;
  const box = scene.add
    .rectangle(x, y, width, height)
    .setOrigin(0)
    .setInteractive({ useHandCursor: true });
  const label = scene.add
    .text(x + SPACING.small, middle - SPACING.hairline, '', TEXT_STYLES.body)
    .setOrigin(...MIDDLE_LEFT);
  const arrowX = x + width - ARROW.inset - ARROW.width / 2;
  const arrow = scene.add.triangle(
    arrowX,
    middle,
    0,
    0,
    ARROW.width,
    0,
    ARROW.width / 2,
    ARROW.height,
  );
  const labelWidth = width - SPACING.small * 2 - ARROW.width - ARROW.inset;
  const flags = { hovered: false, focused: false, changed: false };

  function render() {
    const isLit = flags.hovered || flags.focused;
    box.setFillStyle(isLit ? FILLS.raised : FILLS.field);
    box.setStrokeStyle(BORDER_WIDTH, flags.focused ? FILLS.focus : FILLS.border);
    arrow.setFillStyle(isLit || flags.changed ? FILLS.focus : FILLS.frame);
    label.setColor(flags.changed ? COLORS.highlight : COLORS.text);
  }

  function set(changes) {
    Object.assign(flags, changes);
    render();
  }

  function press() {
    scene.registry.get(AUDIO_KEY)?.play(SOUND_EVENTS.switch);
    onPress();
  }

  box.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, () => {
    set({ hovered: true });
    onHover?.();
  });
  box.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () => set({ hovered: false }));
  onClick(box, () => {
    set({ hovered: false });
    press();
  });
  render();

  return {
    press,
    setLabel: (text) => fitText(label, text, labelWidth),
    setFocused: (focused) => set({ focused }),
    setChanged: (changed) => set({ changed }),
  };
}
