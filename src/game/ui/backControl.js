import Phaser from 'phaser';
import { listenNavigation } from '../../platform/input.js';
import { BUTTON_VARIANTS, createButton } from './kit/button.js';
import { SPACING } from './theme.js';

const TOP_RIGHT = [1, 0];

export function addBackControl(scene, config) {
  const { x, y, origin, depth, label, onBack } = config;
  const button = createButton(scene, {
    x,
    y,
    origin,
    depth,
    label,
    onPress: onBack,
    variant: BUTTON_VARIANTS.plain,
  });
  const stopNavigation = listenNavigation(scene.input.keyboard, { back: onBack });
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, stopNavigation);
  return button;
}

export function addPanelBackControl(scene, area, { label, onBack }) {
  addBackControl(scene, {
    x: area.x + area.width - SPACING.medium,
    y: area.y + SPACING.small,
    origin: TOP_RIGHT,
    label,
    onBack,
  });
}
