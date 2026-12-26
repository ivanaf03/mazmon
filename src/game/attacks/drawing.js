import { OUTLINE_WIDTH, outlineLineStyle, underlineStyle } from './outline.js';

const SWIPE_WIDTH = 3;
const HALF = 2;

function strokeSegment(graphics, start, end) {
  graphics.lineBetween(start.x, start.y, end.x, end.y);
}

function outlinedSegment(graphics, start, end, { width, color, alpha }) {
  underlineStyle(graphics, width, alpha);
  strokeSegment(graphics, start, end);
  graphics.lineStyle(width, color, alpha);
  strokeSegment(graphics, start, end);
}

function swipePath(graphics, { origin, angle, halfAngle, range }) {
  graphics.beginPath();
  graphics.arc(origin.x, origin.y, range, angle - halfAngle, angle + halfAngle);
  graphics.strokePath();
}

export function drawSwipe(graphics, sector, style) {
  underlineStyle(graphics, SWIPE_WIDTH, style.alpha);
  swipePath(graphics, sector);
  graphics.lineStyle(SWIPE_WIDTH, style.color, style.alpha);
  swipePath(graphics, sector);
}

export function drawCircle(graphics, center, radius, style) {
  graphics.fillStyle(style.color, style.alpha);
  graphics.fillCircle(center.x, center.y, radius);
  graphics.lineStyle(style.lineWidth, style.color, style.alpha);
  graphics.strokeCircle(center.x, center.y, radius);
  outlineLineStyle(graphics, style.alpha);
  graphics.strokeCircle(center.x, center.y, radius + (style.lineWidth + OUTLINE_WIDTH) / HALF);
}

export function drawDisc(graphics, center, radius, { color, alpha }) {
  graphics.fillStyle(color, alpha);
  graphics.fillCircle(center.x, center.y, radius);
  outlineLineStyle(graphics, alpha);
  graphics.strokeCircle(center.x, center.y, radius);
}

export function drawBeam(graphics, start, end, { width, ...style }) {
  outlinedSegment(graphics, start, end, { ...style, width });
}
