import Phaser from 'phaser';
import { listenNavigation } from '../../platform/input.js';
import { createButton } from './button.js';

export function addBackControl(scene, config) {
  const { x, y, origin, label, onBack } = config;
  createButton(scene, { x, y, origin, label, onPress: onBack });
  const stopNavigation = listenNavigation(scene.input.keyboard, { back: onBack });
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, stopNavigation);
}
