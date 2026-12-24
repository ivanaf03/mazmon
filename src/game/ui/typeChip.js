import Phaser from 'phaser';
import { FILLS, TEXT_STYLES } from './style.js';

export function typeFillOf(typeChart, typeId) {
  return Phaser.Display.Color.HexStringToColor(typeChart[typeId].color).color;
}

export function createTypeChip(scene, { x, y, width, height }) {
  const box = scene.add.rectangle(x, y, width, height, FILLS.unknownType).setOrigin(0);
  const label = scene.add.text(x + width / 2, y + height / 2, '', TEXT_STYLES.chip).setOrigin(0.5);

  function show(typeChart, typeId) {
    box.setFillStyle(typeFillOf(typeChart, typeId));
    label.setText(typeChart[typeId].name);
  }

  return { box, show };
}
