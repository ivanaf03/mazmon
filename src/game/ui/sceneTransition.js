import Phaser from 'phaser';
import { DURATIONS, FILLS } from './theme.js';

const ARRIVAL_KEY = 'sceneFadeArrival';
const HALVES = 2;
const HALF_MS = DURATIONS.sceneFade / HALVES;
const FADE_COLOR = Phaser.Display.Color.IntegerToRGB(FILLS.background);
const leaving = new WeakSet();

function setInputLocked(scene, locked) {
  scene.input.enabled = !locked;
  if (scene.input.keyboard) scene.input.keyboard.enabled = !locked;
}

export const isLeaving = (scene) => leaving.has(scene);

export function goTo(scene, key, data) {
  if (leaving.has(scene)) return;
  leaving.add(scene);
  scene.registry.set(ARRIVAL_KEY, key);
  setInputLocked(scene, true);
  scene.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () =>
    scene.scene.start(key, data),
  );
  scene.cameras.main.fadeOut(HALF_MS, FADE_COLOR.r, FADE_COLOR.g, FADE_COLOR.b);
}

function arrive(scene) {
  if (scene.registry.get(ARRIVAL_KEY) !== scene.sys.settings.key) return;
  scene.registry.set(ARRIVAL_KEY, null);
  if (scene.cameras.main.fadeEffect.isRunning) return;
  setInputLocked(scene, true);
  scene.cameras.main.fadeIn(HALF_MS, FADE_COLOR.r, FADE_COLOR.g, FADE_COLOR.b);
  scene.time.delayedCall(HALF_MS, () => setInputLocked(scene, false));
}

function leave(scene) {
  leaving.delete(scene);
  setInputLocked(scene, false);
}

export function installSceneTransitions(game) {
  game.scene.scenes.forEach((scene) => {
    scene.sys.events.on(Phaser.Scenes.Events.CREATE, () => arrive(scene));
    scene.sys.events.on(Phaser.Scenes.Events.SHUTDOWN, () => leave(scene));
  });
}
