import Phaser from 'phaser';
import { listenNavigation } from '../../platform/input.js';

export function listenAdvance(scene, onAdvance) {
  const stopNavigation = listenNavigation(scene.input.keyboard, {
    confirm: onAdvance,
    back: onAdvance,
  });
  scene.input.on(Phaser.Input.Events.POINTER_DOWN, onAdvance);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, stopNavigation);
}
