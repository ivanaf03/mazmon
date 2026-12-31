import Phaser from 'phaser';
import { playMove } from '../../audio/interfaceSound.js';
import { shrinkText } from '../fitText.js';
import { COLORS, FILLS, SPACING, TEXT_STYLES } from '../theme.js';
import { createControl } from './formControls.js';

const MARKER = { width: 4, height: 6 };
const LABEL_INSET = 12;
const MIDDLE_LEFT = [0, 0.5];
const VISIBLE = 1;
const INVISIBLE = 0;

function createRow(scene, { definition, area, labelWidth, onHover }) {
  const middle = area.y + area.height / 2;
  const background = scene.add
    .rectangle(area.x, area.y, area.width, area.height)
    .setOrigin(0)
    .setInteractive()
    .on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, onHover);
  const marker = scene.add
    .triangle(
      area.x + SPACING.small,
      middle,
      0,
      0,
      MARKER.width,
      MARKER.height / 2,
      0,
      MARKER.height,
    )
    .setFillStyle(FILLS.focus);
  const label = scene.add
    .text(area.x + LABEL_INSET, middle, definition.label, TEXT_STYLES.body)
    .setOrigin(...MIDDLE_LEFT);
  shrinkText(label, { width: labelWidth - LABEL_INSET - SPACING.tiny });
  const controlArea = {
    x: area.x + labelWidth,
    y: area.y,
    width: area.width - labelWidth,
    height: area.height,
  };
  return {
    control: createControl(scene, { definition, area: controlArea, onHover }),
    setFocused(focused) {
      background.setFillStyle(FILLS.raised, focused ? VISIBLE : INVISIBLE);
      marker.setVisible(focused);
      label.setColor(focused ? COLORS.highlight : COLORS.text);
    },
  };
}

export function createForm(scene, config) {
  const { x, y, width, rowHeight, labelWidth, definitions, onFocus } = config;
  let focused = null;

  function focus(index) {
    if (index !== null && index !== focused) playMove(scene);
    focused = index;
    rows.forEach((row, rowIndex) => row.setFocused(rowIndex === focused));
    if (index !== null) onFocus?.(index);
  }

  const rows = definitions.map((definition, index) =>
    createRow(scene, {
      definition,
      area: { x, y: y + index * rowHeight, width, height: rowHeight - SPACING.hairline },
      labelWidth,
      onHover: () => focus(index),
    }),
  );
  const refresh = () => rows.forEach(({ control }) => control.refresh());

  refresh();
  focus(null);
  return {
    focus,
    focused: () => focused,
    size: rows.length,
    change: (step) => rows[focused]?.control.change?.(step),
    press: () => rows[focused]?.control.press?.(),
    refresh,
  };
}
