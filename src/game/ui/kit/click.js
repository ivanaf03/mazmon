import Phaser from 'phaser';
import { isSwipe } from './swipe.js';

export function onClick(gameObject, handler) {
  let isPressed = false;
  gameObject.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
    isPressed = true;
  });
  gameObject.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () => {
    isPressed = false;
  });
  gameObject.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, (pointer) => {
    if (!isPressed) return;
    isPressed = false;
    if (!isSwipe(pointer)) handler();
  });
  return gameObject;
}
