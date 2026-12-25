import Phaser from 'phaser';
import { listenNavigation } from '../../platform/input.js';
import { BUTTON_VARIANTS, createButton } from './kit/button.js';

export function addBackControl(scene, config) {
  const { x, y, origin, label, onBack } = config;
  createButton(scene, { x, y, origin, label, onPress: onBack, variant: BUTTON_VARIANTS.plain });
  const stopNavigation = listenNavigation(scene.input.keyboard, { back: onBack });
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, stopNavigation);
}
