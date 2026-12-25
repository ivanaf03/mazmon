import { ATTACK_OUTLINE } from '../ui/theme.js';

const FULL_ALPHA = 1;
const BOTH_SIDES = 2;

export const OUTLINE_WIDTH = ATTACK_OUTLINE.width;

export function outlineAlpha(alpha) {
  return Math.min(FULL_ALPHA, alpha * ATTACK_OUTLINE.alphaScale);
}

export function outlineLineStyle(graphics, alpha, width = OUTLINE_WIDTH) {
  graphics.lineStyle(width, ATTACK_OUTLINE.color, outlineAlpha(alpha));
  return graphics;
}

export function underlineStyle(graphics, lineWidth, alpha) {
  return outlineLineStyle(graphics, alpha, lineWidth + OUTLINE_WIDTH * BOTH_SIDES);
}

export function outlineShape(shape) {
  return shape.setStrokeStyle(OUTLINE_WIDTH, ATTACK_OUTLINE.color, FULL_ALPHA);
}
