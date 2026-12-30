import Phaser from 'phaser';
import { fillTemplate } from '../ui/format.js';
import { SPACING, TEXT_STYLES } from '../ui/theme.js';
import { VIEW } from '../ui/viewport.js';

export const OFFLINE_KEY = 'offline';

const PERCENT = 100;

export function createOfflineBadge(scene, text) {
  const { registry } = scene;
  if (!registry.has(OFFLINE_KEY)) return;
  const label = scene.add
    .text(SPACING.small, VIEW.height - SPACING.tiny, '', TEXT_STYLES.plate)
    .setOrigin(0, 1);
  const eventName = Phaser.Data.Events.CHANGE_DATA_KEY + OFFLINE_KEY;

  function draw() {
    const { status, progress = 0 } = registry.get(OFFLINE_KEY);
    label.setText(fillTemplate(text[status], { percent: Math.floor(progress * PERCENT) }));
  }

  draw();
  registry.events.on(eventName, draw);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => registry.events.off(eventName, draw));
}
