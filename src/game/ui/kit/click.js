import Phaser from 'phaser';

export function onClick(gameObject, handler) {
  let isPressed = false;
  gameObject.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
    isPressed = true;
  });
  gameObject.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () => {
    isPressed = false;
  });
  gameObject.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => {
    if (!isPressed) return;
    isPressed = false;
    handler();
  });
  return gameObject;
}
