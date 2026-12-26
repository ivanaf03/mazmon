import Phaser from 'phaser';
import { stoneKeyFor } from '../assets/stones.js';
import { FILLS, SPACING, TEXT_STYLES } from './theme.js';

const LINE = { normal: 1, focused: 2 };

function createCell(scene, item, { x, y, width, height, onFocus, onPick }) {
  const frame = scene.add
    .rectangle(x, y, width, height, FILLS.cell)
    .setOrigin(0)
    .setInteractive({ useHandCursor: true })
    .on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, onFocus)
    .on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, onPick);
  const centerX = x + width / 2;
  const image = scene.add
    .image(centerX, y + SPACING.tiny, stoneKeyFor(item.type))
    .setOrigin(0.5, 0);
  const caption = scene.add
    .text(centerX, y + height, item.caption, TEXT_STYLES.chip)
    .setOrigin(0.5, 1);
  return { frame, parts: [frame, image, caption] };
}

export function createStoneGrid(scene, config) {
  const { x, y, columns, cell, items, onFocus = () => {}, onPick = () => {} } = config;
  const cells = items.map((item, index) =>
    createCell(scene, item, {
      x: x + (index % columns) * (cell.width + cell.gap),
      y: y + Math.floor(index / columns) * (cell.height + cell.gap),
      width: cell.width,
      height: cell.height,
      onFocus: () => focus(index),
      onPick: () => {
        focus(index);
        onPick(index);
      },
    }),
  );
  let focused = -1;

  function focus(index) {
    if (index === focused || !cells[index]) return;
    focused = index;
    cells.forEach(({ frame }, cellIndex) => {
      const isFocused = cellIndex === focused;
      frame.setStrokeStyle(
        isFocused ? LINE.focused : LINE.normal,
        isFocused ? FILLS.selection : FILLS.border,
      );
    });
    onFocus(focused);
  }

  return {
    focus,
    current: () => focused,
    move(stepX, stepY) {
      const next = focused + stepX + stepY * columns;
      focus(Phaser.Math.Clamp(next, 0, cells.length - 1));
    },
    isAtRightEdge: () => focused % columns === columns - 1 || focused === cells.length - 1,
    destroy: () => cells.flatMap(({ parts }) => parts).forEach((part) => part.destroy()),
  };
}
