import Phaser from 'phaser';
import { fitText } from './fitText.js';
import { onClick } from './kit/click.js';
import { createMark } from './kit/mark.js';
import { createScrollbar } from './kit/scrollbar.js';
import { FILLS, SPACING, TEXT_STYLES } from './theme.js';

const LINE = { normal: 1, focused: 2 };
const SCROLLBAR = { width: 3, gap: 2 };
const NOTHING = -1;

function createCell(scene, item, { x, width, height, onHover, onPick }) {
  const frame = scene.add
    .rectangle(x, 0, width, height, FILLS.cell)
    .setOrigin(0)
    .setInteractive({ useHandCursor: true })
    .on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, () => onHover(true))
    .on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () => onHover(false));
  onClick(frame, onPick);
  const centerX = x + width / 2;
  const image = item.textureKey && scene.add.image(centerX, 0, item.textureKey).setOrigin(0.5, 0);
  const caption = scene.add.text(centerX, 0, '', TEXT_STYLES.chip).setOrigin(0.5, 1);
  fitText(caption, item.caption, width);
  const mark = createMark(scene, { x, y: 0 });
  const parts = [frame, image, caption, mark].filter(Boolean);
  return {
    frame,
    mark,
    placeAt(y) {
      frame.setY(y);
      image?.setY(y + SPACING.tiny);
      caption.setY(y + height);
      mark.placeAt(y);
    },
    setVisible: (visible) => parts.forEach((part) => part.setVisible(visible)),
  };
}

export function createItemGrid(scene, config) {
  const { x, y, columns, cell, items } = config;
  const { onFocus = () => {}, onPreview = () => {}, onPick = () => {} } = config;
  const rowCount = Math.ceil(items.length / columns);
  const visibleRows = Math.min(rowCount, config.visibleRows ?? rowCount);
  const rowHeight = cell.height + cell.gap;
  const rowOf = (index) => Math.floor(index / columns);
  const cells = items.map((item, index) =>
    createCell(scene, item, {
      x: x + (index % columns) * (cell.width + cell.gap),
      width: cell.width,
      height: cell.height,
      onHover: (isOver) => hover(isOver ? index : NOTHING),
      onPick: () => {
        focus(index);
        onPick(index);
      },
    }),
  );
  const scrollbar = createScrollbar(scene, {
    x: x + columns * (cell.width + cell.gap) - cell.gap + SCROLLBAR.gap,
    y,
    width: SCROLLBAR.width,
    height: visibleRows * rowHeight - cell.gap,
    visibleRows,
    onScroll: (row) => scrollTo(row),
  });
  let focused = NOTHING;
  let hovered = NOTHING;
  let firstRow = 0;

  function scrollTo(row) {
    firstRow = Phaser.Math.Clamp(row, 0, rowCount - visibleRows);
    cells.forEach((entry, index) => {
      const shownRow = rowOf(index) - firstRow;
      entry.placeAt(y + shownRow * rowHeight);
      entry.setVisible(shownRow >= 0 && shownRow < visibleRows);
    });
    scrollbar.show({ firstRow, rowCount });
  }

  function reveal(index) {
    const row = rowOf(index);
    if (row < firstRow) scrollTo(row);
    if (row >= firstRow + visibleRows) scrollTo(row - visibleRows + 1);
  }

  function draw() {
    cells.forEach(({ frame }, index) => {
      const isFocused = index === focused;
      const border = index === hovered ? FILLS.frame : (items[index].color ?? FILLS.border);
      frame.setStrokeStyle(
        isFocused ? LINE.focused : LINE.normal,
        isFocused ? FILLS.selection : border,
      );
    });
  }

  function preview() {
    const shown = hovered === NOTHING ? focused : hovered;
    if (shown !== NOTHING) onPreview(shown);
  }

  function hover(index) {
    hovered = index;
    draw();
    preview();
  }

  function focus(index) {
    if (index === focused || !cells[index]) return;
    focused = index;
    reveal(index);
    draw();
    onFocus(focused);
    preview();
  }

  function onWheel(pointer, currentlyOver, deltaX, deltaY) {
    scrollTo(firstRow + Math.sign(deltaY));
  }

  scrollTo(0);
  draw();
  if (rowCount > visibleRows) scene.input.on(Phaser.Input.Events.POINTER_WHEEL, onWheel);
  return {
    focus,
    blur() {
      focused = NOTHING;
      draw();
    },
    current: () => focused,
    move(stepX, stepY) {
      hovered = NOTHING;
      const next = focused + stepX + stepY * columns;
      focus(Phaser.Math.Clamp(next, 0, cells.length - 1));
    },
    setMarks: (counts) => cells.forEach(({ mark }, index) => mark.show(counts[index])),
    isAtRightEdge: () => focused % columns === columns - 1 || focused === cells.length - 1,
    isAtBottom: () => rowOf(focused) === rowCount - 1,
  };
}
