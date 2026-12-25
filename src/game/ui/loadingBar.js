import Phaser from 'phaser';
import { FILLS, TEXT_STYLES } from './style.js';

const BAR = { width: 160, height: 6, captionGap: 12 };

export function showLoadingBar(scene, caption) {
  const x = (scene.scale.width - BAR.width) / 2;
  const y = scene.scale.height / 2;
  const label = scene.add
    .text(scene.scale.width / 2, y - BAR.captionGap, caption, TEXT_STYLES.body)
    .setOrigin(0.5);
  const bar = scene.add.graphics();
  const draw = (progress) => {
    bar.clear();
    bar.fillStyle(FILLS.barTrack).fillRect(x, y, BAR.width, BAR.height);
    bar.fillStyle(FILLS.barFill).fillRect(x, y, BAR.width * progress, BAR.height);
  };
  draw(0);
  scene.load.on(Phaser.Loader.Events.PROGRESS, draw);
  scene.load.once(Phaser.Loader.Events.COMPLETE, () => {
    label.destroy();
    bar.destroy();
  });
}
