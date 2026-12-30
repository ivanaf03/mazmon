import Phaser from 'phaser';
import { isTouchDevice } from './touchMode.js';

const LANDSCAPE = 'landscape';

export function installFullscreen(scale) {
  if (!isTouchDevice || !scale.fullscreen.available) return;
  scale.on(Phaser.Scale.Events.ENTER_FULLSCREEN, () => scale.lockOrientation(LANDSCAPE));
  window.addEventListener('touchend', () => {
    if (!scale.isFullscreen) scale.startFullscreen();
  });
}
