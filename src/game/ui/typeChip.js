import Phaser from 'phaser';
import { createChip } from './kit/chip.js';

export function typeFillOf(typeChart, typeId) {
  return Phaser.Display.Color.HexStringToColor(typeChart[typeId].color).color;
}

export function createTypeChip(scene, area) {
  const chip = createChip(scene, area);
  return {
    box: chip.box,
    text: chip.text,
    show: (typeChart, typeId) => chip.show(typeChart[typeId].name, typeFillOf(typeChart, typeId)),
  };
}
