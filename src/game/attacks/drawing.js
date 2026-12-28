import { distanceBetween, pointAt } from '../../core/combat/geometry.js';
import { angleBetween } from '../../core/movement/direction.js';
import { OUTLINE_WIDTH, outlineLineStyle, underlineStyle } from './outline.js';
import { EFFECT_LIGHT } from '../ui/theme.js';

const HALF = 2;
const FULL_TURN = Math.PI * 2;
const QUARTER_TURN = Math.PI / 2;
const BOLT = { jointSpacing: 10, minimumJoints: 3, swing: 4 };
const WEB_SPOKES = 8;
const WEB_RINGS = [0.4, 0.7, 1];
const WEB_FILL_RATIO = 0.4;
const WEB_THREAD_WIDTH = 1;
const WEB_THREAD_ALPHA = 0.75;

function strokeSegment(graphics, start, end) {
  graphics.lineBetween(start.x, start.y, end.x, end.y);
}

export function drawCircle(graphics, center, radius, style) {
  graphics.fillStyle(style.color, style.alpha);
  graphics.fillCircle(center.x, center.y, radius);
  graphics.lineStyle(style.lineWidth, style.color, style.alpha);
  graphics.strokeCircle(center.x, center.y, radius);
  outlineLineStyle(graphics, style.alpha);
  graphics.strokeCircle(center.x, center.y, radius + (style.lineWidth + OUTLINE_WIDTH) / HALF);
}

function webCorners(center, radius) {
  return Array.from({ length: WEB_SPOKES }, (unused, index) =>
    pointAt(center, (FULL_TURN * index) / WEB_SPOKES, radius),
  );
}

export function drawWeb(graphics, center, radius, { color, alpha }) {
  graphics.fillStyle(color, alpha * WEB_FILL_RATIO);
  graphics.fillPoints(webCorners(center, radius), true);
  outlineLineStyle(graphics, alpha);
  graphics.strokePoints(webCorners(center, radius + OUTLINE_WIDTH), true);
  graphics.lineStyle(WEB_THREAD_WIDTH, EFFECT_LIGHT.highlight, WEB_THREAD_ALPHA);
  webCorners(center, radius).forEach((corner) => strokeSegment(graphics, center, corner));
  WEB_RINGS.forEach((ratio) => graphics.strokePoints(webCorners(center, radius * ratio), true));
}

export function drawDisc(graphics, center, radius, { color, alpha }) {
  graphics.fillStyle(color, alpha);
  graphics.fillCircle(center.x, center.y, radius);
  outlineLineStyle(graphics, alpha);
  graphics.strokeCircle(center.x, center.y, radius);
}

function boltPoints(start, end) {
  const length = distanceBetween(start, end);
  const angle = angleBetween(start, end);
  const joints = Math.max(BOLT.minimumJoints, Math.round(length / BOLT.jointSpacing));
  return Array.from({ length: joints + 1 }, (unused, index) => {
    const isEnd = index === 0 || index === joints;
    const swing = index % 2 === 0 ? BOLT.swing : -BOLT.swing;
    const onLine = pointAt(start, angle, (length * index) / joints);
    return pointAt(onLine, angle + QUARTER_TURN, isEnd ? 0 : swing);
  });
}

export function drawBolt(graphics, start, end, { width, color, alpha }) {
  const points = boltPoints(start, end);
  underlineStyle(graphics, width, alpha);
  graphics.strokePoints(points);
  graphics.lineStyle(width, color, alpha);
  graphics.strokePoints(points);
}
