import Phaser from 'phaser';
import { closeIris, openIris } from './ballIris.js';
import { DURATIONS, FILLS } from './theme.js';

const ARRIVAL_KEY = 'sceneFadeArrival';
const BALL_SCENES = new Set(['Menu', 'TeamSelect', 'Dungeon', 'TestSetup']);
const FADE_COLOR = Phaser.Display.Color.IntegerToRGB(FILLS.background);
const leaving = new WeakSet();

function setInputLocked(scene, locked) {
  scene.input.enabled = !locked;
  if (scene.input.keyboard) scene.input.keyboard.enabled = !locked;
}

export const isLeaving = (scene) => leaving.has(scene);

const keyOf = (scene) => scene.sys.settings.key;

const isBallTransition = (from, to) =>
  from !== to && (BALL_SCENES.has(from) || BALL_SCENES.has(to));

function fadeOut(scene, usesBall) {
  const { r, g, b } = FADE_COLOR;
  if (usesBall) scene.cameras.main.fadeOut(DURATIONS.ballFade, r, g, b, closeIris(scene));
  else scene.cameras.main.fadeOut(DURATIONS.pageFade, r, g, b);
}

function fadeIn(scene, usesBall) {
  const { r, g, b } = FADE_COLOR;
  const duration = usesBall ? DURATIONS.ballFade : DURATIONS.pageFade;
  scene.cameras.main.fadeIn(duration, r, g, b, usesBall ? openIris(scene) : undefined);
  scene.time.delayedCall(duration, () => setInputLocked(scene, false));
}

export function goTo(scene, key, data) {
  if (leaving.has(scene)) return;
  leaving.add(scene);
  const usesBall = isBallTransition(keyOf(scene), key);
  scene.registry.set(ARRIVAL_KEY, { key, usesBall });
  setInputLocked(scene, true);
  scene.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () =>
    scene.scene.start(key, data),
  );
  fadeOut(scene, usesBall);
}

function arrive(scene) {
  const arrival = scene.registry.get(ARRIVAL_KEY);
  if (arrival?.key !== keyOf(scene)) return;
  scene.registry.set(ARRIVAL_KEY, null);
  if (scene.cameras.main.fadeEffect.isRunning) return;
  setInputLocked(scene, true);
  fadeIn(scene, arrival.usesBall);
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
