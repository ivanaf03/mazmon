import { DEPTHS, TEXT_STYLES } from '../ui/theme.js';

const GAP = 6;
const WRAP_WIDTH = 220;

export function createPrompt(scene) {
  const label = scene.add
    .text(0, 0, '', {
      ...TEXT_STYLES.plate,
      align: 'center',
      wordWrap: { width: WRAP_WIDTH },
    })
    .setOrigin(0.5, 0)
    .setDepth(DEPTHS.interface)
    .setVisible(false);
  return {
    show: ({ x, y }, content) =>
      label
        .setText(content)
        .setPosition(x, y + GAP)
        .setVisible(true),
    hide: () => label.setVisible(false),
  };
}
