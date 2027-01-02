import Phaser from 'phaser';
import { playMove } from '../audio/interfaceSound.js';
import { fitText } from './fitText.js';
import { onClick } from './kit/click.js';
import { listenScroll } from './kit/scroll.js';
import { createScrollbar } from './kit/scrollbar.js';
import { COLORS, FILLS, SPACING, TEXT_STYLES } from './theme.js';

const ROW_HEIGHT = 14;
const MAX_ROWS = 14;
const SWATCH = { size: 7, inset: 4 };
const SCROLLBAR = { width: 3, gap: 2 };
const LINE = { normal: 0, focused: 1 };
const MIDDLE_LEFT = [0, 0.5];
const DEPTH = 1;

function createChoice(scene, { option, isCurrent, onHover, onPick }) {
  const box = scene.add
    .rectangle(0, 0, 1, ROW_HEIGHT - SPACING.hairline)
    .setOrigin(0)
    .setInteractive({ useHandCursor: true })
    .on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, onHover);
  onClick(box, onPick);
  const swatch = option.fill && scene.add.rectangle(0, 0, SWATCH.size, SWATCH.size, option.fill);
  swatch?.setOrigin(...MIDDLE_LEFT);
  const label = scene.add
    .text(0, 0, option.label, isCurrent ? TEXT_STYLES.accent : TEXT_STYLES.body)
    .setOrigin(...MIDDLE_LEFT);
  const parts = [box, swatch, label].filter(Boolean);
  parts.forEach((part) => part.setDepth(DEPTH));
  const labelInset = swatch ? SWATCH.inset * 2 + SWATCH.size : SPACING.medium;
  let left = 0;

  return {
    width: labelInset + label.width + SPACING.medium,
    setColumn(x, width) {
      left = x;
      box.setSize(width, box.height);
      fitText(label, option.label, width - labelInset - SPACING.medium);
    },
    placeAt(y) {
      const middle = y + ROW_HEIGHT / 2;
      box.setPosition(left, y);
      swatch?.setPosition(left + SWATCH.inset, middle);
      label.setPosition(left + labelInset, middle - SPACING.hairline);
    },
    setVisible: (visible) => parts.forEach((part) => part.setVisible(visible)),
    setFocused(focused) {
      box.setFillStyle(focused || isCurrent ? FILLS.raised : FILLS.panel);
      box.setStrokeStyle(focused ? LINE.focused : LINE.normal, FILLS.focus);
      label.setColor(focused || isCurrent ? COLORS.highlight : COLORS.text);
    },
  };
}

function gridShape(choices, { maxWidth, maxHeight }) {
  const choiceWidth = Math.max(...choices.map(({ width }) => width));
  const shownRows = Math.min(MAX_ROWS, Math.floor(maxHeight / ROW_HEIGHT));
  const scrollSpace = SCROLLBAR.width + SCROLLBAR.gap;
  const fitting = Math.max(1, Math.floor((maxWidth - scrollSpace) / choiceWidth));
  const columns = Math.min(Math.ceil(choices.length / shownRows), fitting);
  const rowCount = Math.ceil(choices.length / columns);
  const visibleRows = Math.min(rowCount, shownRows);
  const barSpace = rowCount > visibleRows ? scrollSpace : 0;
  return {
    columns,
    rowCount,
    visibleRows,
    barSpace,
    width: Math.min(maxWidth, choiceWidth * columns + barSpace),
  };
}

export function createChoiceColumns(scene, config) {
  const { options, currentIndex, onFocus, onPick } = config;
  const choices = options.map((option, index) =>
    createChoice(scene, {
      option,
      isCurrent: index === currentIndex,
      onHover: () => focus(index),
      onPick: () => onPick(index),
    }),
  );
  const { columns, rowCount, visibleRows, barSpace, width } = gridShape(choices, config);
  const rowOf = (index) => Math.floor(index / columns);
  let focused = 0;
  let firstRow = 0;
  let top = 0;
  let scrollbar = null;

  function scrollTo(row) {
    firstRow = Phaser.Math.Clamp(row, 0, rowCount - visibleRows);
    choices.forEach((choice, index) => {
      const shownRow = rowOf(index) - firstRow;
      choice.placeAt(top + shownRow * ROW_HEIGHT);
      choice.setVisible(shownRow >= 0 && shownRow < visibleRows);
    });
    scrollbar?.show({ firstRow, rowCount });
  }

  function reveal(index) {
    const row = rowOf(index);
    if (row < firstRow) scrollTo(row);
    if (row >= firstRow + visibleRows) scrollTo(row - visibleRows + 1);
  }

  function focus(index) {
    if (index !== focused) playMove(scene);
    focused = index;
    reveal(index);
    choices.forEach((choice, choiceIndex) => choice.setFocused(choiceIndex === focused));
    onFocus(focused);
  }

  function moveVertically(step) {
    const row = Phaser.Math.Wrap(rowOf(focused) + step, 0, rowCount);
    focus(Math.min(row * columns + (focused % columns), choices.length - 1));
  }

  function addScrolling({ x, y }) {
    scrollbar = createScrollbar(scene, {
      x,
      y,
      width: SCROLLBAR.width,
      height: visibleRows * ROW_HEIGHT - SPACING.hairline,
      visibleRows,
      onScroll: (row) => scrollTo(row),
    });
    listenScroll(scene, {
      stepHeight: ROW_HEIGHT,
      onScroll: (steps) => scrollTo(firstRow + steps),
    });
  }

  return {
    width,
    height: visibleRows * ROW_HEIGHT,
    focus,
    focused: () => focused,
    moveSideways: (step) => focus(Phaser.Math.Clamp(focused + step, 0, choices.length - 1)),
    moveVertically,
    place(x, y, placedWidth) {
      top = y;
      const columnWidth = (placedWidth - barSpace) / columns;
      choices.forEach((choice, index) =>
        choice.setColumn(x + (index % columns) * columnWidth, columnWidth),
      );
      if (barSpace > 0) addScrolling({ x: x + placedWidth - SCROLLBAR.width, y });
      scrollTo(firstRow);
    },
  };
}
