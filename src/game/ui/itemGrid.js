import Phaser from 'phaser';
import { FILLS, SPACING, TEXT_STYLES } from './theme.js';

const LINE = { normal: 1, focused: 2 };
const SCROLLBAR = { width: 2, gap: 2 };

function createCell(scene, item, { x, width, height, onFocus, onPick }) {
  const frame = scene.add
    .rectangle(x, 0, width, height, FILLS.cell)
    .setOrigin(0)
    .setInteractive({ useHandCursor: true })
    .on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, onFocus)
    .on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, onPick);
  const centerX = x + width / 2;
  const image = item.textureKey && scene.add.image(centerX, 0, item.textureKey).setOrigin(0.5, 0);
  const caption = scene.add.text(centerX, 0, item.caption, TEXT_STYLES.chip).setOrigin(0.5, 1);
  const parts = [frame, image, caption].filter(Boolean);
  return {
    frame,
    parts,
    placeAt(y) {
      frame.setY(y);
      image?.setY(y + SPACING.tiny);
      caption.setY(y + height);
    },
    setVisible: (visible) => parts.forEach((part) => part.setVisible(visible)),
  };
}

function createScrollbar(scene, { x, y, height, rowCount, visibleRows }) {
  const bar = (length, color) =>
    scene.add.rectangle(x, y, SCROLLBAR.width, length, color).setOrigin(0);
  const parts = [bar(height, FILLS.barTrack), bar((height * visibleRows) / rowCount, FILLS.frame)];
  return { parts, show: (firstRow) => parts[1].setY(y + (height * firstRow) / rowCount) };
}

export function createItemGrid(scene, config) {
  const { x, y, columns, cell, items, onFocus = () => {}, onPick = () => {} } = config;
  const rowCount = Math.ceil(items.length / columns);
  const visibleRows = Math.min(rowCount, config.visibleRows ?? rowCount);
  const rowHeight = cell.height + cell.gap;
  const rowOf = (index) => Math.floor(index / columns);
  const cells = items.map((item, index) =>
    createCell(scene, item, {
      x: x + (index % columns) * (cell.width + cell.gap),
      width: cell.width,
      height: cell.height,
      onFocus: () => focus(index),
      onPick: () => {
        focus(index);
        onPick(index);
      },
    }),
  );
  const area = {
    width: columns * (cell.width + cell.gap),
    height: visibleRows * rowHeight - cell.gap,
  };
  const scrollbar =
    rowCount > visibleRows
      ? createScrollbar(scene, {
          x: x + area.width - cell.gap + SCROLLBAR.gap,
          y,
          height: area.height,
          rowCount,
          visibleRows,
        })
      : null;
  let focused = -1;
  let firstRow = 0;

  function scrollTo(row) {
    firstRow = Phaser.Math.Clamp(row, 0, rowCount - visibleRows);
    cells.forEach((entry, index) => {
      const shownRow = rowOf(index) - firstRow;
      entry.placeAt(y + shownRow * rowHeight);
      entry.setVisible(shownRow >= 0 && shownRow < visibleRows);
    });
    scrollbar?.show(firstRow);
  }

  function reveal(index) {
    const row = rowOf(index);
    if (row < firstRow) scrollTo(row);
    if (row >= firstRow + visibleRows) scrollTo(row - visibleRows + 1);
  }

  function drawFocus() {
    cells.forEach(({ frame }, cellIndex) => {
      const isFocused = cellIndex === focused;
      frame.setStrokeStyle(
        isFocused ? LINE.focused : LINE.normal,
        isFocused ? FILLS.selection : FILLS.border,
      );
    });
  }

  function focus(index) {
    if (index === focused || !cells[index]) return;
    focused = index;
    reveal(index);
    drawFocus();
    onFocus(focused);
  }

  function onWheel(pointer, currentlyOver, deltaX, deltaY) {
    scrollTo(firstRow + Math.sign(deltaY));
  }

  scrollTo(0);
  if (scrollbar) scene.input.on(Phaser.Input.Events.POINTER_WHEEL, onWheel);
  return {
    focus,
    blur() {
      focused = -1;
      drawFocus();
    },
    current: () => focused,
    move(stepX, stepY) {
      const next = focused + stepX + stepY * columns;
      focus(Phaser.Math.Clamp(next, 0, cells.length - 1));
    },
    isAtRightEdge: () => focused % columns === columns - 1 || focused === cells.length - 1,
  };
}
