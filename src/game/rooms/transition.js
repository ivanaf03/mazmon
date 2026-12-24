import Phaser from 'phaser';

const CAMERA_EVENTS = Phaser.Cameras.Scene2D.Events;

function lock(scene) {
  scene.locked = true;
  scene.physics.pause();
}

function onceCamera(scene, eventName, handler) {
  const camera = scene.cameras.main;
  camera.once(eventName, handler);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => camera.off(eventName, handler));
  return camera;
}

export function fadeInThenUnlock(scene, durationMs) {
  lock(scene);
  const unlock = () => {
    scene.locked = false;
    scene.physics.resume();
  };
  onceCamera(scene, CAMERA_EVENTS.FADE_IN_COMPLETE, unlock).fadeIn(durationMs);
}

export function lockAndFadeOut(scene, durationMs, then) {
  if (scene.locked) return;
  lock(scene);
  onceCamera(scene, CAMERA_EVENTS.FADE_OUT_COMPLETE, then).fadeOut(durationMs);
}
