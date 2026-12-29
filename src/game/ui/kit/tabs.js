import Phaser from 'phaser';
import { listenNavigation } from '../../../platform/input.js';
import { FILLS, SPACING } from '../theme.js';
import { BUTTON_VARIANTS, createButton } from './button.js';

const TOP_LEFT = [0, 0];
const DIVIDER_OFFSET_Y = 15;
const DIVIDER_HEIGHT = 1;
const TAB_KEY = 'TAB';
const NEXT_TAB_INTENT = 'nextTab';
const NEXT = 1;
const PREVIOUS = -1;

function filledWidth(buttons) {
  return buttons.reduce((total, button) => total + button.width(), 0);
}

function placeInRow(buttons, { x, width, gap }) {
  const available = width - SPACING.small;
  const fit = available / filledWidth(buttons);
  if (fit < 1) buttons.forEach((button) => button.shrinkLabel(fit));
  const room = (available - filledWidth(buttons)) / Math.max(1, buttons.length - 1);
  const spacing = Phaser.Math.Clamp(room, 0, gap);
  buttons.reduce((left, button) => {
    button.setX(left);
    return left + button.width() + spacing;
  }, x);
}

export function createTabs(scene, config) {
  const {
    x,
    y,
    width,
    labels,
    current,
    onSelect,
    intent = NEXT_TAB_INTENT,
    gap = SPACING.wide,
    reserved = 0,
  } = config;
  const open = (index) => {
    const wrapped = Phaser.Math.Wrap(index, 0, labels.length);
    if (wrapped !== current) onSelect(wrapped);
  };
  const buttons = labels.map((label, index) => {
    const button = createButton(scene, {
      x,
      y,
      label,
      origin: TOP_LEFT,
      variant: BUTTON_VARIANTS.plain,
      onPress: () => open(index),
    });
    button.setSelected(index === current);
    return button;
  });
  placeInRow(buttons, { x: x + SPACING.small, width: width - reserved, gap });
  scene.add.rectangle(x, y + DIVIDER_OFFSET_Y, width, DIVIDER_HEIGHT, FILLS.divider).setOrigin(0);
  scene.input.keyboard.addCapture(TAB_KEY);
  const stopNavigation = listenNavigation(scene.input.keyboard, {
    [intent]: (event) => open(current + (event?.shiftKey ? PREVIOUS : NEXT)),
  });
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, stopNavigation);
}
