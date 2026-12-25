import { angleBetween } from '../../movement/direction.js';
import {
  distanceBetween,
  distanceToSegment,
  isInCircle,
  isInSector,
  signedAngleGap,
} from '../geometry.js';

export const AREA_KINDS = Object.freeze({
  circle: 'circle',
  band: 'band',
  ring: 'ring',
  sector: 'sector',
});

function isOutsideGap(ring, point, padding) {
  if (ring.gapHalfAngle <= 0) return true;
  const distance = Math.max(distanceBetween(ring.center, point), padding);
  const paddingAngle = Math.asin(Math.min(1, padding / distance));
  const gap = Math.abs(signedAngleGap(ring.gapAngle, angleBetween(ring.center, point)));
  return gap > ring.gapHalfAngle - paddingAngle;
}

export function ringBandContains(ring, { inner, outer }, point, padding) {
  const distance = distanceBetween(ring.center, point);
  if (distance < inner - padding || distance > outer + padding) return false;
  return isOutsideGap(ring, point, padding);
}

const CONTAINS = {
  circle: (area, point, padding) => isInCircle(area.center, area.radius, point, padding),
  band: (area, point, padding) =>
    distanceToSegment(point, area.start, area.end) <= area.width / 2 + padding,
  ring: (area, point, padding) =>
    ringBandContains(area, { inner: area.innerRadius, outer: area.outerRadius }, point, padding),
  sector: (area, point, padding) => isInSector(area, point, padding),
};

const MS_PER_SECOND = 1000;

export function waveFront(ring, { speed, thickness }, elapsedMs) {
  const radius = ring.innerRadius + (speed * elapsedMs) / MS_PER_SECOND;
  if (radius - thickness / 2 > ring.outerRadius) return null;
  return {
    radius,
    inner: Math.max(ring.innerRadius, radius - thickness / 2),
    outer: Math.min(ring.outerRadius, radius + thickness / 2),
  };
}

export function areaContains(area, point, padding = 0) {
  return CONTAINS[area.kind](area, point, padding);
}

export function anyAreaContains(areas, point, padding = 0) {
  return areas.some((area) => areaContains(area, point, padding));
}

export function circleArea(center, radius) {
  return { kind: AREA_KINDS.circle, center, radius };
}

export function bandArea(start, end, width) {
  return { kind: AREA_KINDS.band, start, end, width };
}

export function sectorArea(origin, { angle, halfAngle, range }) {
  return { kind: AREA_KINDS.sector, origin, angle, halfAngle, range };
}

export function areaOrigin(area) {
  if (area.kind === AREA_KINDS.band) return area.start;
  if (area.kind === AREA_KINDS.sector) return area.origin;
  return area.center;
}
