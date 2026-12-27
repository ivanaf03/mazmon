import { distanceBetween } from '../../core/combat/geometry.js';

export function nearestSpot(spots, actor, maxDistance) {
  const near = spots.filter((spot) => distanceBetween(actor, spot) <= maxDistance);
  if (near.length === 0) return null;
  return near.reduce((best, spot) =>
    distanceBetween(actor, spot) < distanceBetween(actor, best) ? spot : best,
  );
}
