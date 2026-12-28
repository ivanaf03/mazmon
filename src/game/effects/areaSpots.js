import { distanceBetween, pointAt, signedAngleGap } from '../../core/combat/geometry.js';
import { angleBetween } from '../../core/movement/direction.js';

const FULL_TURN = Math.PI * 2;
const QUARTER_TURN = Math.PI / 2;
const SMALLEST_RING = 0.65;

function spread(from, to, spacing) {
  const length = to - from;
  if (length <= 0) return [(from + to) / 2];
  const gaps = Math.floor(length / spacing);
  if (gaps === 0) return [(from + to) / 2];
  return Array.from({ length: gaps + 1 }, (unused, index) => from + (length * index) / gaps);
}

function turnAround(center, radius, spacing) {
  const count = Math.max(1, Math.floor((FULL_TURN * radius) / spacing));
  return Array.from({ length: count }, (unused, index) =>
    pointAt(center, (FULL_TURN * index) / count, radius),
  );
}

export function isInGap({ gapAngle, gapHalfAngle }, angle) {
  return gapHalfAngle > 0 && Math.abs(signedAngleGap(gapAngle, angle)) <= gapHalfAngle;
}

const SPOTS = {
  circle({ center, radius }, { spacing, margin }) {
    const reach = radius - margin;
    if (reach < spacing * SMALLEST_RING) return [center];
    const rings = Math.max(1, Math.round(reach / spacing));
    const around = Array.from({ length: rings }, (unused, index) =>
      turnAround(center, (reach * (index + 1)) / rings, spacing),
    );
    return [center, ...around.flat()];
  },
  band({ start, end, width }, { spacing, margin }) {
    const angle = angleBetween(start, end);
    const half = width / 2 - margin;
    const along = spread(margin, distanceBetween(start, end) - margin, spacing);
    return spread(-half, half, spacing).flatMap((side) => {
      const origin = pointAt(start, angle + QUARTER_TURN, half > 0 ? side : 0);
      return along.map((distance) => pointAt(origin, angle, distance));
    });
  },
  sector({ origin, angle, halfAngle, range }, { spacing, margin }) {
    return spread(spacing, range - margin, spacing).flatMap((distance) => {
      const reach = halfAngle - margin / distance;
      return spread(-reach, reach, spacing / distance).map((turn) =>
        pointAt(origin, angle + (reach > 0 ? turn : 0), distance),
      );
    });
  },
  ring(ring, { spacing, margin }) {
    const { center, innerRadius, outerRadius } = ring;
    return spread(innerRadius + margin, outerRadius - margin, spacing)
      .flatMap((distance) => turnAround(center, distance, spacing))
      .filter((point) => !isInGap(ring, angleBetween(center, point)));
  },
};

function thinOut(spots, limit) {
  if (spots.length <= limit) return spots;
  const step = spots.length / limit;
  return Array.from({ length: limit }, (unused, index) => spots[Math.floor(index * step)]);
}

export function spotsIn(area, { spacing, margin, perArea }) {
  return thinOut(SPOTS[area.kind](area, { spacing, margin }), perArea);
}
