import { pointAt } from '../../core/combat/geometry.js';
import { OUTLINE_WIDTH, outlineLineStyle, underlineStyle } from './outline.js';
import { EFFECT_LIGHT } from '../ui/theme.js';

const SWIPE_WIDTH = 3;
const HALF = 2;
const FULL_TURN = Math.PI * 2;
const WEB_SPOKES = 8;
const WEB_RINGS = [0.4, 0.7, 1];
const WEB_FILL_RATIO = 0.4;
const WEB_THREAD_WIDTH = 1;
const WEB_THREAD_ALPHA = 0.75;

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

export function drawBeam(graphics, start, end, { width, ...style }) {
  outlinedSegment(graphics, start, end, { ...style, width });
}
