import { PLAQUE, dress } from './kit/skin.js';
import { FILLS, SPACING, TEXT_STYLES } from './theme.js';

const HEIGHT = 11;
const TEXT_OFFSET = { x: 0.5, y: -1.5 };

export function createKeyCap(scene, { y, key }) {
  const label = scene.add.text(0, TEXT_OFFSET.y, '', TEXT_STYLES.ink).setOrigin(0.5);
  const cap = dress(scene, PLAQUE, { x: 0, y: 0, width: HEIGHT, height: HEIGHT })
    .setOrigin(0, 0.5)
    .setTint(FILLS.silk);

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
      cap.setTint(isLit ? FILLS.accent : FILLS.silk);
    },
  };
}
