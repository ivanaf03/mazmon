import Phaser from 'phaser';
import { isTouchDevice } from '../../platform/touchMode.js';
import { HUD_SCENE } from './hudReport.js';

export const PAUSE_SCENE = 'Pause';

const PORTRAIT = 'portrait';

export function openPause(scene) {
  if (!scene.scene.isActive() || scene.locked) return;
  scene.scene.pause();
  scene.scene.pause(HUD_SCENE);
  scene.scene.launch(PAUSE_SCENE, {
    returnTo: scene.scene.key,
    bagAccess: scene.bagAccess,
    onAbandon: () => scene.flow?.abandon(),
  });
}

export function pauseOnBlur(scene) {
  const onBlur = () => openPause(scene);
  scene.game.events.on(Phaser.Core.Events.BLUR, onBlur);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
    scene.game.events.off(Phaser.Core.Events.BLUR, onBlur),
  );
}

export function pauseOnPortrait(scene) {
  if (!isTouchDevice) return;
  const onTurn = (orientation) => {
    if (orientation.startsWith(PORTRAIT)) openPause(scene);
  };
  scene.scale.on(Phaser.Scale.Events.ORIENTATION_CHANGE, onTurn);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
    scene.scale.off(Phaser.Scale.Events.ORIENTATION_CHANGE, onTurn),
  );
}
