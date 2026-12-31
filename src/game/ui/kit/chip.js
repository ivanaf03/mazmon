import { fontSizeOf, shrinkText } from '../fitText.js';
import { FILLS, TEXT_STYLES } from '../theme.js';
import { PLAQUE, dress } from './skin.js';

export function createChip(scene, { x, y, width, height, label = '', fill = FILLS.unknownType }) {
  const box = dress(scene, PLAQUE, { x, y, width, height }).setTint(fill);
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
      box.setTint(newFill);
      text.setText(newLabel);
      fit();
    },
    setX(nextX) {
      box.setX(nextX);
      text.setX(nextX + width / 2);
    },
    setVisible(visible) {
      box.setVisible(visible);
      text.setVisible(visible);
    },
  };
}
