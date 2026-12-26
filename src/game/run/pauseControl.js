import Phaser from 'phaser';
import { HUD_SCENE } from './hudReport.js';

export const PAUSE_SCENE = 'Pause';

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
