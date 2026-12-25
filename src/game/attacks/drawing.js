import { pointAt } from '../../core/combat/geometry.js';
import { OUTLINE_WIDTH, outlineLineStyle, underlineStyle } from './outline.js';

const SWIPE_WIDTH = 3;
const SPARK_WIDTH = 1;
const SPARK_ALPHA = 1;
const FULL_TURN = Math.PI * 2;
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

function sectorPath(graphics, { origin, angle, halfAngle, range }) {
  graphics.slice(origin.x, origin.y, range, angle - halfAngle, angle + halfAngle);
}

function swipePath(graphics, { origin, angle, halfAngle, range }) {
  graphics.beginPath();
  graphics.arc(origin.x, origin.y, range, angle - halfAngle, angle + halfAngle);
  graphics.strokePath();
}

export function drawAimLine(graphics, origin, { angle, length }, style) {
  const end = pointAt(origin, angle, length);
  outlinedSegment(graphics, origin, end, { ...style, width: style.lineWidth });
}

export function drawSector(graphics, sector, style) {
  graphics.fillStyle(style.color, style.alpha);
  sectorPath(graphics, sector);
  graphics.fillPath();
  outlineLineStyle(graphics, style.alpha);
  sectorPath(graphics, sector);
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

export function drawBeam(graphics, start, end, { width, ...style }) {
  outlinedSegment(graphics, start, end, { ...style, width });
}

export function drawSparks(graphics, center, { count, innerRadius, length, color }) {
  for (let index = 0; index < count; index += 1) {
    const angle = (FULL_TURN * index) / count;
    const start = pointAt(center, angle, innerRadius);
    const end = pointAt(center, angle, innerRadius + length);
    outlinedSegment(graphics, start, end, { width: SPARK_WIDTH, color, alpha: SPARK_ALPHA });
  }
}
