import Phaser from 'phaser';
import { SWIPE_DISTANCE } from './swipe.js';

const GHOST = { depth: 2000, alpha: 0.85 };
const NOWHERE = null;

export function makeDraggable(scene, gameObject, config) {
  const { ghost, targetAt, canDrag = () => true, onStart, onAim, onEnd, onDrop } = config;
  let image = null;
  let target = NOWHERE;
  let hasMoved = false;

  const positionOf = (pointer) => pointer.positionToCamera(scene.cameras.main);

  function aimAt(nextTarget) {
    if (nextTarget === target) return;
    target = nextTarget;
    onAim?.(target);
  }

  function start(pointer) {
    hasMoved = true;
    if (!canDrag(pointer)) return;
    const { x, y } = positionOf(pointer);
    const { textureKey, scale = 1 } = ghost();
    image = scene.add
      .image(x, y, textureKey)
      .setScale(scale)
      .setAlpha(GHOST.alpha)
      .setDepth(GHOST.depth);
    onStart?.();
  }

  function follow(pointer) {
    if (!image) return;
    const point = positionOf(pointer);
    image.setPosition(point.x, point.y);
    aimAt(targetAt(point));
  }

  function cancel() {
    image?.destroy();
    image = null;
    aimAt(NOWHERE);
    onEnd?.();
  }

  function finish() {
    if (!image) return;
    const dropped = target;
    cancel();
    onDrop(dropped);
  }

  scene.input.dragDistanceThreshold = SWIPE_DISTANCE;
  scene.input.setDraggable(gameObject);
  gameObject
    .on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
      hasMoved = false;
    })
    .on(Phaser.Input.Events.GAMEOBJECT_DRAG_START, start)
    .on(Phaser.Input.Events.GAMEOBJECT_DRAG, follow)
    .on(Phaser.Input.Events.GAMEOBJECT_DRAG_END, finish);
  scene.events.on(Phaser.Scenes.Events.PAUSE, cancel);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
    scene.events.off(Phaser.Scenes.Events.PAUSE, cancel),
  );

  return { hasMoved: () => hasMoved };
}
