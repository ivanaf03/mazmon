import Phaser from 'phaser';
import { listenNavigation } from '../../../platform/input.js';
import { FILLS, SPACING, TEXT_STYLES } from '../theme.js';
import { BUTTON_VARIANTS, createButton } from './button.js';

const TOP_LEFT = [0, 0];
const DIVIDER_OFFSET_Y = 15;
const DIVIDER_HEIGHT = 1;
const CURRENT_MARK_HEIGHT = 2;
const TAB_KEY = 'TAB';
const NEXT = 1;
const PREVIOUS = -1;

export function createTabs(scene, { x, y, width, labels, current, onSelect }) {
  const open = (index) => {
    const wrapped = Phaser.Math.Wrap(index, 0, labels.length);
    if (wrapped !== current) onSelect(wrapped);
  };
  let tabX = x + SPACING.medium;
  labels.forEach((label, index) => {
    const isCurrent = index === current;
    const button = createButton(scene, {
      x: tabX,
      y,
      label,
      origin: TOP_LEFT,
      variant: BUTTON_VARIANTS.plain,
      style: isCurrent ? TEXT_STYLES.accent : TEXT_STYLES.body,
      onPress: () => open(index),
    });
    if (isCurrent) {
      const bounds = button.bounds();
      button.setFocused(true);
      scene.add
        .rectangle(
          bounds.x,
          y + DIVIDER_OFFSET_Y - 1,
          bounds.width,
          CURRENT_MARK_HEIGHT,
          FILLS.focus,
        )
        .setOrigin(0);
    }
    tabX += button.width() + SPACING.wide;
  });
  scene.add.rectangle(x, y + DIVIDER_OFFSET_Y, width, DIVIDER_HEIGHT, FILLS.divider).setOrigin(0);
  scene.input.keyboard.addCapture(TAB_KEY);
  const stopNavigation = listenNavigation(scene.input.keyboard, {
    nextTab: (event) => open(current + (event?.shiftKey ? PREVIOUS : NEXT)),
  });
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, stopNavigation);
}
