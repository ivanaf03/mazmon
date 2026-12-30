import { fontSizeOf, shrinkText } from '../ui/fitText.js';
import { FILLS, SPACING, TEXT_STYLES } from '../ui/theme.js';

const DOT_SIZE = 4;

export function createStatusLine(scene, { x, y, width }) {
  const textX = x + DOT_SIZE + SPACING.small;
  const dot = scene.add.rectangle(x, y, DOT_SIZE, DOT_SIZE).setOrigin(0, 0.5);
  const label = scene.add.text(textX, y, '', TEXT_STYLES.muted).setOrigin(0, 0.5);
  const fullSize = fontSizeOf(label);

  return {
    show({ status, message }) {
      dot.setFillStyle(FILLS.accountStatus[status]);
      label.setText(message);
      shrinkText(label, { width: x + width - textX }, fullSize);
    },
  };
}
