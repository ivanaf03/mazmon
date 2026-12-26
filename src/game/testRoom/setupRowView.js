import Phaser from 'phaser';
import { fitText } from '../ui/fitText.js';
import { BUTTON_VARIANTS, createButton } from '../ui/kit/button.js';
import { COLORS, FILLS, TEXT_STYLES } from '../ui/theme.js';

const LAYOUT = {
  firstRowY: 34,
  rowSpacing: 12,
  markerX: 14,
  labelX: 24,
  previousX: 132,
  valueX: 146,
  valueWidth: 304,
  nextX: 462,
};
const MARKER = { width: 4, height: 6 };
const LEFT_MIDDLE = [0, 0.5];
const SINGLE_STEP = 1;

function createValue(scene, { definition, y, onPick }) {
  if (!definition.pick) {
    const text = scene.add.text(LAYOUT.valueX, y, '', TEXT_STYLES.body).setOrigin(...LEFT_MIDDLE);
    return { setLabel: (label) => fitText(text, label, LAYOUT.valueWidth) };
  }
  return createButton(scene, {
    x: LAYOUT.valueX,
    y,
    label: '',
    origin: LEFT_MIDDLE,
    variant: BUTTON_VARIANTS.plain,
    onPress: onPick,
  });
}

function createRow(scene, { definition, index, focus }) {
  const y = LAYOUT.firstRowY + index * LAYOUT.rowSpacing;
  const change = (step) => {
    focus(index);
    definition.change(step);
  };
  const label = scene.add
    .text(LAYOUT.labelX, y, definition.label, TEXT_STYLES.body)
    .setOrigin(...LEFT_MIDDLE);
  const arrow = (x, symbol, step) =>
    createButton(scene, {
      x,
      y,
      label: symbol,
      variant: BUTTON_VARIANTS.plain,
      onPress: () => change(step),
    });
  arrow(LAYOUT.previousX, '<', -SINGLE_STEP);
  arrow(LAYOUT.nextX, '>', SINGLE_STEP);
  const onPick = () => {
    focus(index);
    definition.pick();
  };
  return { ...definition, y, label, value: createValue(scene, { definition, y, onPick }) };
}

export function createSetupRows(scene, definitions) {
  let focused = 0;
  const marker = scene.add
    .triangle(LAYOUT.markerX, 0, 0, 0, MARKER.width, MARKER.height / 2, 0, MARKER.height)
    .setFillStyle(FILLS.focus);

  function focus(index) {
    focused = Phaser.Math.Wrap(index, 0, rows.length);
    rows.forEach((row, rowIndex) => {
      row.label.setColor(rowIndex === focused ? COLORS.highlight : COLORS.text);
    });
    marker.setPosition(LAYOUT.markerX, rows[focused].y);
  }

  const rows = definitions.map((definition, index) =>
    createRow(scene, { definition, index, focus }),
  );

  return {
    focus,
    moveFocus: (step) => focus(focused + step),
    current: () => rows[focused],
    refresh: () => rows.forEach((row) => row.value.setLabel(row.describe())),
  };
}
