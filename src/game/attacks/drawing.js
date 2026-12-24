import { pointAt } from '../../core/combat/geometry.js';

const SWIPE_WIDTH = 3;
const SPARK_WIDTH = 1;
const SPARK_ALPHA = 1;
const FULL_TURN = Math.PI * 2;

export function drawAimLine(graphics, origin, { angle, length }, style) {
  const end = pointAt(origin, angle, length);
  graphics.lineStyle(style.lineWidth, style.color, style.alpha);
  graphics.lineBetween(origin.x, origin.y, end.x, end.y);
}

export function drawSector(graphics, sector, style) {
  const { origin, angle, halfAngle, range } = sector;
  graphics.fillStyle(style.color, style.alpha);
  graphics.slice(origin.x, origin.y, range, angle - halfAngle, angle + halfAngle);
  graphics.fillPath();
}

export function drawSwipe(graphics, sector, style) {
  const { origin, angle, halfAngle, range } = sector;
  graphics.lineStyle(SWIPE_WIDTH, style.color, style.alpha);
  graphics.beginPath();
  graphics.arc(origin.x, origin.y, range, angle - halfAngle, angle + halfAngle);
  graphics.strokePath();
}

export function drawCircle(graphics, center, radius, style) {
  graphics.fillStyle(style.color, style.alpha);
  graphics.fillCircle(center.x, center.y, radius);
  graphics.lineStyle(style.lineWidth, style.color, style.alpha);
  graphics.strokeCircle(center.x, center.y, radius);
}

export function drawBeam(graphics, start, end, { width, ...style }) {
  graphics.lineStyle(width, style.color, style.alpha);
  graphics.lineBetween(start.x, start.y, end.x, end.y);
}

export function drawSparks(graphics, center, { count, innerRadius, length, color }) {
  graphics.lineStyle(SPARK_WIDTH, color, SPARK_ALPHA);
  for (let index = 0; index < count; index += 1) {
    const angle = (FULL_TURN * index) / count;
    const start = pointAt(center, angle, innerRadius);
    const end = pointAt(center, angle, innerRadius + length);
    graphics.lineBetween(start.x, start.y, end.x, end.y);
  }
}
