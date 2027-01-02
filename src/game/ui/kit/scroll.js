import Phaser from 'phaser';
import { SCROLLBAR_NAME } from './scrollbar.js';
import { isSwipe, isVerticalSwipe } from './swipe.js';

export function listenScroll(scene, { stepHeight, onScroll }) {
  let isDecided = false;
  let anchorY = null;

  const heightOf = (pointer) => pointer.positionToCamera(scene.cameras.main).y;

  function begin(pointer, currentlyOver) {
    isDecided = currentlyOver.some(({ name }) => name === SCROLLBAR_NAME);
    anchorY = null;
  }

  function follow(pointer) {
    if (!pointer.isDown || !isSwipe(pointer)) return;
    if (!isDecided) {
      isDecided = true;
      if (isVerticalSwipe(pointer)) anchorY = heightOf(pointer);
    }
    if (anchorY === null) return;
    const steps = Math.trunc((anchorY - heightOf(pointer)) / stepHeight);
    if (steps === 0) return;
    anchorY -= steps * stepHeight;
    onScroll(steps);
  }

  function wheel(pointer, currentlyOver, deltaX, deltaY) {
    onScroll(Math.sign(deltaY));
  }

  scene.input.on(Phaser.Input.Events.POINTER_WHEEL, wheel);
  scene.input.on(Phaser.Input.Events.POINTER_DOWN, begin);
  scene.input.on(Phaser.Input.Events.POINTER_MOVE, follow);
  return () => {
    scene.input.off(Phaser.Input.Events.POINTER_WHEEL, wheel);
    scene.input.off(Phaser.Input.Events.POINTER_DOWN, begin);
    scene.input.off(Phaser.Input.Events.POINTER_MOVE, follow);
  };
}
