import { fontSizeOf, shrinkText } from '../fitText.js';
import { FILLS, TEXT_STYLES } from '../theme.js';

export function createChip(scene, { x, y, width, height, label = '', fill = FILLS.unknownType }) {
  const box = scene.add.rectangle(x, y, width, height, fill).setOrigin(0);
  const text = scene.add
    .text(x + width / 2, y + height / 2, label, TEXT_STYLES.chip)
    .setOrigin(0.5);
  const fullSize = fontSizeOf(text);
  const fit = () => shrinkText(text, { width }, fullSize);
  fit();

  return {
    box,
    text,
    show(newLabel, newFill) {
      box.setFillStyle(newFill);
      text.setText(newLabel);
      fit();
    },
    setVisible(visible) {
      box.setVisible(visible);
      text.setVisible(visible);
    },
  };
}
