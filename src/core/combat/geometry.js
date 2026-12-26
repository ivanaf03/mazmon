import { angleBetween } from '../movement/direction.js';

const FULL_TURN = Math.PI * 2;

export function distanceBetween(from, to) {
  return Math.hypot(to.x - from.x, to.y - from.y);
}

export function pointAt(origin, angle, distance) {
  return { x: origin.x + Math.cos(angle) * distance, y: origin.y + Math.sin(angle) * distance };
}

export function signedAngleGap(from, to) {
  const gap = (to - from) % FULL_TURN;
  if (gap > Math.PI) return gap - FULL_TURN;
  if (gap < -Math.PI) return gap + FULL_TURN;
  return gap;
}

export function rotateToward(current, target, maxStep) {
  const gap = signedAngleGap(current, target);
  return current + Math.sign(gap) * Math.min(Math.abs(gap), maxStep);
}

export function reflectAngle(angle, { flipsX, flipsY }) {
  const x = Math.cos(angle) * (flipsX ? -1 : 1);
  const y = Math.sin(angle) * (flipsY ? -1 : 1);
  return Math.atan2(y, x);
}

export function isInCircle(center, radius, point, padding = 0) {
  return distanceBetween(center, point) <= radius + padding;
}

export function isInSector(sector, point, padding = 0) {
  const { origin, angle, halfAngle, range } = sector;
  const distance = distanceBetween(origin, point);
  if (distance > range + padding) return false;
  if (distance <= padding) return true;
  return Math.abs(signedAngleGap(angle, angleBetween(origin, point))) <= halfAngle;
}

export function distanceToSegment(point, start, end) {
  const deltaX = end.x - start.x;
  const deltaY = end.y - start.y;
  const lengthSquared = deltaX * deltaX + deltaY * deltaY;
  if (lengthSquared === 0) return distanceBetween(point, start);
  const projection = ((point.x - start.x) * deltaX + (point.y - start.y) * deltaY) / lengthSquared;
  const along = Math.min(1, Math.max(0, projection));
  return distanceBetween(point, { x: start.x + along * deltaX, y: start.y + along * deltaY });
}

export function clampToRange(origin, target, range) {
  if (distanceBetween(origin, target) <= range) return { x: target.x, y: target.y };
  return pointAt(origin, angleBetween(origin, target), range);
}
