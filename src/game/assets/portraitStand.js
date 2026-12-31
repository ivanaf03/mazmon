import Phaser from 'phaser';

const FEET_OFFSET = 12;
const SMALLEST_SCALE = 1;
const LARGEST_SCALE = 2;
const CENTERED = 0.5;

export function standIn(sprite, { headOffset }, { top, height, largestScale = LARGEST_SCALE }) {
  const bodyHeight = headOffset + FEET_OFFSET;
  const fitting = Math.floor(height / bodyHeight);
  const scale = Phaser.Math.Clamp(fitting, SMALLEST_SCALE, largestScale);
  const spare = (height - bodyHeight * scale) * CENTERED;
  return sprite.setScale(scale).setY(Math.round(top + spare + headOffset * scale));
}
