import { distanceBetween } from '../geometry.js';

function nearestWithin(from, points, radius) {
  return points
    .map((point) => ({ point, distance: distanceBetween(from, point) }))
    .filter(({ distance }) => distance <= radius)
    .reduce((best, entry) => (!best || entry.distance < best.distance ? entry : best), null);
}

export function chainPath(start, candidates, { targets, radius }) {
  const hops = [];
  let from = start;
  let remaining = candidates;
  while (hops.length < targets) {
    const nearest = nearestWithin(from, remaining, radius);
    if (!nearest) return hops;
    hops.push({ from, to: nearest.point });
    from = nearest.point;
    remaining = remaining.filter((point) => point !== nearest.point);
  }
  return hops;
}
