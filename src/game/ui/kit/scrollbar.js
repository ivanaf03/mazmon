import Phaser from 'phaser';
import { isTouchDevice } from '../../../platform/touchMode.js';
import { FILLS } from '../theme.js';

export const SCROLLBAR_NAME = 'scrollbar';

const HIT_OVERHANG = isTouchDevice ? 8 : 3;
const MINIMUM_THUMB = 10;

export function createScrollbar(scene, { x, y, width, height, visibleRows, onScroll }) {
  const track = scene.add.rectangle(x, y, width, height, FILLS.barTrack).setOrigin(0);
  const thumb = scene.add.rectangle(x, y, width, height, FILLS.frame).setOrigin(0);
  const hitArea = scene.add
    .rectangle(x - HIT_OVERHANG, y, width + HIT_OVERHANG * 2, height)
    .setOrigin(0)
    .setName(SCROLLBAR_NAME)
    .setInteractive({ useHandCursor: true, draggable: true });
  let lastFirstRow = 0;

  function followPointer(pointer) {
    const pointerY = pointer.positionToCamera(scene.cameras.main).y;
    const travel = height - thumb.height;
    const ratio = Phaser.Math.Clamp((pointerY - y - thumb.height / 2) / travel, 0, 1);
    onScroll(Math.round(ratio * lastFirstRow));
  }

  hitArea.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, followPointer);
  hitArea.on(Phaser.Input.Events.GAMEOBJECT_DRAG, followPointer);

  return {
    show({ firstRow, rowCount }) {
      lastFirstRow = Math.max(0, rowCount - visibleRows);
      const isNeeded = lastFirstRow > 0;
      [track, thumb, hitArea].forEach((part) => part.setVisible(isNeeded));
      if (!isNeeded) return;
      thumb.setSize(width, Math.max(MINIMUM_THUMB, (height * visibleRows) / rowCount));
      thumb.setY(y + ((height - thumb.height) * firstRow) / lastFirstRow);
    },
    destroy: () => [track, thumb, hitArea].forEach((part) => part.destroy()),
  };
}
