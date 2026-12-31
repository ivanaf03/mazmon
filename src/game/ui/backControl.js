import Phaser from 'phaser';
import { listenNavigation } from '../../platform/input.js';
import { playSound } from '../audio/interfaceSound.js';
import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { BUTTON_VARIANTS, createButton } from './kit/button.js';
import { SPACING } from './theme.js';

const TOP_RIGHT = [1, 0];

export function addBackControl(scene, config) {
  const { x, y, origin, depth, label, onBack, sound = SOUND_EVENTS.back } = config;
  const button = createButton(scene, {
    x,
    y,
    origin,
    depth,
    label,
    sound,
    onPress: onBack,
    variant: BUTTON_VARIANTS.plain,
  });
  const stopNavigation = listenNavigation(scene.input.keyboard, {
    back() {
      playSound(scene, sound);
      onBack();
    },
  });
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
