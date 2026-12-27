import { FILLS, TEXT_STYLES } from '../theme.js';

const SIZE = { width: 11, height: 11 };

export function createMark(scene, { x, y }) {
  const box = scene.add.rectangle(x, y, SIZE.width, SIZE.height, FILLS.focus).setOrigin(0);
  const label = scene.add
    .text(x + SIZE.width / 2, y + SIZE.height / 2, '', TEXT_STYLES.ink)
    .setOrigin(0.5);
  let count = 0;
  let isInView = true;

  function render() {
    [box, label].forEach((part) => part.setVisible(isInView && count > 0));
  }

  render();
  return {
    show(nextCount) {
      count = nextCount;
      label.setText(String(count));
      render();
    },
    placeAt(nextY) {
      box.setY(nextY);
      label.setY(nextY + SIZE.height / 2);
    },
    setVisible(visible) {
      isInView = visible;
      render();
    },
  };
}
