import { dress, slotLook, wearLook } from './skin.js';

const RIM = { inset: 1.5, width: 1 };

export function createCell(scene, { x, y, width, height }) {
  const box = dress(scene, slotLook({}), { x, y, width, height });
  const rim = scene.add
    .rectangle(x + RIM.inset, y + RIM.inset, width - RIM.inset * 2, height - RIM.inset * 2)
    .setOrigin(0)
    .setVisible(false);
  let isColored = false;
  let isShown = true;

  function render() {
    box.setVisible(isShown);
    rim.setVisible(isShown && isColored);
  }

  return {
    box,
    parts: [box, rim],
    show({ color = null, ...flags }) {
      wearLook(box, slotLook(flags));
      isColored = color !== null;
      if (isColored) rim.setStrokeStyle(RIM.width, color);
      render();
    },
    placeAt(nextY) {
      box.setY(nextY);
      rim.setY(nextY + RIM.inset);
    },
    setVisible(visible) {
      isShown = visible;
      render();
    },
  };
}
