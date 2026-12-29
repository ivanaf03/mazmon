import { COLORS, FILLS, SPACING, TEXT_STYLES } from './theme.js';

const HEIGHT = 11;
const BORDER_WIDTH = 1;
const TEXT_OFFSET = { x: 0.5, y: -1.5 };

export function createKeyCap(scene, { y, key }) {
  const label = scene.add.text(0, TEXT_OFFSET.y, '', TEXT_STYLES.body).setOrigin(0.5);
  const cap = scene.add
    .rectangle(0, 0, HEIGHT, HEIGHT, FILLS.raised)
    .setOrigin(0, 0.5)
    .setStrokeStyle(BORDER_WIDTH, FILLS.silk);

  let width = HEIGHT;

  function setKey(nextKey) {
    label.setText(nextKey);
    width = Math.max(HEIGHT, Math.ceil(label.width) + SPACING.small);
    label.setX(width / 2 + TEXT_OFFSET.x);
    cap.setSize(width, HEIGHT);
  }

  setKey(key);
  return {
    view: scene.add.container(0, y, [cap, label]),
    get width() {
      return width;
    },
    setKey,
    setLit(isLit) {
      cap.setStrokeStyle(BORDER_WIDTH, isLit ? FILLS.accent : FILLS.silk);
      label.setColor(isLit ? COLORS.highlight : COLORS.text);
    },
  };
}
