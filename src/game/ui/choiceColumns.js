import Phaser from 'phaser';
import { playMove } from '../audio/interfaceSound.js';
import { onClick } from './kit/click.js';
import { COLORS, FILLS, SPACING, TEXT_STYLES } from './theme.js';

const ROW_HEIGHT = 14;
const MAX_ROWS = 14;
const SWATCH = { size: 7, inset: 4 };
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
  [box, swatch, label].forEach((part) => part?.setDepth(DEPTH));
  const labelInset = swatch ? SWATCH.inset * 2 + SWATCH.size : SPACING.medium;

  return {
    width: labelInset + label.width + SPACING.medium,
    place(x, y, width) {
      const middle = y + ROW_HEIGHT / 2;
      box.setPosition(x, y).setSize(width, box.height);
      swatch?.setPosition(x + SWATCH.inset, middle);
      label.setPosition(x + labelInset, middle - SPACING.hairline);
    },
    setFocused(focused) {
      box.setFillStyle(focused || isCurrent ? FILLS.raised : FILLS.panel);
      box.setStrokeStyle(focused ? LINE.focused : LINE.normal, FILLS.focus);
      label.setColor(focused || isCurrent ? COLORS.highlight : COLORS.text);
    },
  };
}

export function createChoiceColumns(scene, { options, currentIndex, onFocus, onPick }) {
  const columnCount = Math.ceil(options.length / MAX_ROWS);
  const rowCount = Math.ceil(options.length / columnCount);
  const choices = options.map((option, index) =>
    createChoice(scene, {
      option,
      isCurrent: index === currentIndex,
      onHover: () => focus(index),
      onPick: () => onPick(index),
    }),
  );
  let focused = 0;

  function focus(index) {
    if (index !== focused) playMove(scene);
    focused = index;
    choices.forEach((choice, choiceIndex) => choice.setFocused(choiceIndex === focused));
    onFocus(focused);
  }

  function moveSideways(step) {
    const next = focused + step * rowCount;
    if (next >= 0) focus(Math.min(next, choices.length - 1));
  }

  return {
    width: Math.max(...choices.map(({ width }) => width)) * columnCount,
    height: rowCount * ROW_HEIGHT,
    focus,
    focused: () => focused,
    moveSideways,
    moveVertically: (step) => focus(Phaser.Math.Wrap(focused + step, 0, choices.length)),
    place(x, y, width) {
      const columnWidth = width / columnCount;
      choices.forEach((choice, index) => {
        const column = Math.floor(index / rowCount);
        const row = index % rowCount;
        choice.place(x + column * columnWidth, y + row * ROW_HEIGHT, columnWidth);
      });
    },
  };
}
