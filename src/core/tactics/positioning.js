import { distanceBetween, pointAt, signedAngleGap } from '../combat/geometry.js';
import { angleBetween } from '../movement/direction.js';

const NO_SPIN = 0;

export function spinAwayFrom(angle, others, minimumGap) {
  const nearest = others
    .map((other) => signedAngleGap(angle, other))
    .reduce((best, gap) => (Math.abs(gap) < Math.abs(best) ? gap : best), Infinity);
  if (Math.abs(nearest) >= minimumGap) return NO_SPIN;
  return nearest > 0 ? -1 : 1;
}

export function orbitPoint(center, position, { radius, spin, stride }) {
  return pointAt(center, angleBetween(center, position) + (spin * stride) / radius, radius);
}

export function guardPoint(threat, ward, { distance, closestRatio }) {
  const reach = Math.min(distance, distanceBetween(threat, ward) * closestRatio);
  return pointAt(threat, angleBetween(threat, ward), reach);
}

export function nearestTo(position, points) {
  return points.reduce(
    (best, point) =>
      !best || distanceBetween(position, point) < distanceBetween(position, best) ? point : best,
    null,
  );
}
