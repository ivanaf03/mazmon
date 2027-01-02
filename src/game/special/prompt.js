import Phaser from 'phaser';
import { DEPTHS, HUD_STRIP, TEXT_STYLES } from '../ui/theme.js';
import { playAreaOf } from '../ui/viewport.js';

const GAP = 6;
const WRAP_WIDTH = 300;

export function createPrompt(scene) {
  const area = playAreaOf(scene);
  const bottom = area.y + area.height - HUD_STRIP.height;
  const label = scene.add
    .text(0, 0, '', {
      ...TEXT_STYLES.plate,
      align: 'center',
      wordWrap: { width: WRAP_WIDTH },
    })
    .setOrigin(0.5, 0)
    .setDepth(DEPTHS.interface)
    .setVisible(false);

  function placeNear({ x, y }) {
    const half = label.width / 2;
    label.setPosition(
      Phaser.Math.Clamp(x, area.x + half, area.x + area.width - half),
      Math.min(y + GAP, bottom - label.height),
    );
  }

  return {
    show(spot, content) {
      label.setText(content).setVisible(true);
      placeNear(spot);
    },
    hide: () => label.setVisible(false),
  };
}
