import Phaser from 'phaser';
import { showNotice } from './notice.js';

export const STORAGE_WARNING_KEY = 'storageWarning';
const SHOWN_KEY = 'storageWarningShown';

export function watchStorageWarning(scene, message) {
  const { registry } = scene;
  const eventName = Phaser.Data.Events.CHANGE_DATA_KEY + STORAGE_WARNING_KEY;

  function showOnce() {
    if (!registry.get(STORAGE_WARNING_KEY) || registry.get(SHOWN_KEY)) return;
    registry.set(SHOWN_KEY, true);
    showNotice(scene, message);
  }

  showOnce();
  registry.events.on(eventName, showOnce);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => registry.events.off(eventName, showOnce));
}
