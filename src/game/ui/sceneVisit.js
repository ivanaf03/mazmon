import Phaser from 'phaser';
import { isLeaving } from './sceneTransition.js';

export function trackVisit(scene) {
  let isOpen = true;
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    isOpen = false;
  });
  return () => isOpen && !isLeaving(scene);
}
