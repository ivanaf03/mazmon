import Phaser from 'phaser';
import { resolveAction } from '../actors/animations.js';

const ALPHA_CHANNEL = 3;
const CHANNELS = 4;
const { CanvasPool } = Phaser.Display.Canvas;

function firstOpaqueRow({ data, width, height }) {
  for (let index = ALPHA_CHANNEL; index < data.length; index += CHANNELS) {
    if (data[index] > 0) return Math.floor(index / CHANNELS / width);
  }
  return height;
}

export function headOffsetOf(texture, sprite) {
  const { x, y, frameWidth, frameHeight } = sprite.animations[resolveAction(sprite, 'idle')];
  const canvas = CanvasPool.create2D(texture, frameWidth, frameHeight);
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.clearRect(0, 0, frameWidth, frameHeight);
  context.drawImage(texture.getSourceImage(), -x, -y);
  const top = firstOpaqueRow(context.getImageData(0, 0, frameWidth, frameHeight));
  CanvasPool.remove(canvas);
  return frameHeight / 2 - top;
}
