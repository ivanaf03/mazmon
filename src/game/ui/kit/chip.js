import { FILLS, TEXT_STYLES } from '../theme.js';

export function createChip(scene, { x, y, width, height, label = '', fill = FILLS.unknownType }) {
  const box = scene.add.rectangle(x, y, width, height, fill).setOrigin(0);
  const text = scene.add
    .text(x + width / 2, y + height / 2, label, TEXT_STYLES.chip)
    .setOrigin(0.5);

  return {
    box,
    text,
    show(newLabel, newFill) {
      box.setFillStyle(newFill);
      text.setText(newLabel);
    },
    setVisible(visible) {
      box.setVisible(visible);
      text.setVisible(visible);
    },
  };
}
