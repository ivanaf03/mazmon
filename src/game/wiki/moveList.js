import Phaser from 'phaser';
import { shrinkText } from '../ui/fitText.js';
import { createPanel } from '../ui/kit/panel.js';
import { FILLS, TEXT_STYLES } from '../ui/theme.js';
import { createTypeChip } from '../ui/typeChip.js';

const LAYOUT = {
  rowHeight: 13,
  chipWidth: 60,
  chipInset: 1,
  nameGap: 4,
  frameWidth: 1,
};
const MARGIN = 2;
const LEFT_MIDDLE = [0, 0.5];

function addRow(scene, config) {
  const { x, y, width, attack, typeChart, onHover } = config;
  const { rowHeight, chipWidth, chipInset, nameGap } = LAYOUT;
  const chip = createTypeChip(scene, {
    x,
    y: y + chipInset,
    width: chipWidth,
    height: rowHeight - chipInset * 2,
  });
  chip.show(typeChart, attack.type);
  const nameX = x + chipWidth + nameGap;
  const name = scene.add
    .text(nameX, y + rowHeight / 2, attack.name, TEXT_STYLES.body)
    .setOrigin(...LEFT_MIDDLE);
  shrinkText(name, { width: x + width - nameX });
  scene.add
    .rectangle(x, y, width, rowHeight)
    .setOrigin(0)
    .setInteractive({ useHandCursor: true })
    .on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, onHover);
}

export function createMoveList(scene, config) {
  const { x, y, width, attacks, typeChart, onSelect } = config;
  const { rowHeight, frameWidth } = LAYOUT;
  let selected = 0;
  createPanel(scene, {
    x: x - MARGIN,
    y: y - MARGIN,
    width: width + MARGIN * 2,
    height: attacks.length * rowHeight + MARGIN * 2,
  });
  attacks.forEach((attack, index) => {
    const rowY = y + index * rowHeight;
    addRow(scene, { x, y: rowY, width, attack, typeChart, onHover: () => select(index) });
  });
  const frame = scene.add
    .rectangle(x, y, width, rowHeight)
    .setOrigin(0)
    .setStrokeStyle(frameWidth, FILLS.selection);

  function select(index) {
    selected = Phaser.Math.Wrap(index, 0, attacks.length);
    frame.setY(y + selected * rowHeight);
    onSelect(attacks[selected]);
  }

  select(selected);
  return { move: (delta) => select(selected + delta) };
}
