import Phaser from 'phaser';
import { listenNavigation } from '../../platform/input.js';

export function createPressGate(scene, lockMs) {
  let unlockAt = 0;
  return {
    accept() {
      if (scene.time.now < unlockAt) return false;
      unlockAt = scene.time.now + lockMs;
      return true;
    },
  };
}

export function listenCapsuleControls(scene, { onEmptyPress, onHelp, onConfirm }) {
  scene.input.on(Phaser.Input.Events.POINTER_DOWN, (pointer, currentlyOver) => {
    if (currentlyOver.length === 0) onEmptyPress();
  });
  const stop = listenNavigation(scene.input.keyboard, { confirm: onConfirm, help: onHelp });
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, stop);
}
