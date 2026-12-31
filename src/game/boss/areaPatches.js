import { AREA_KINDS } from '../../core/combat/boss/areas.js';
import { distanceBetween, pointAt } from '../../core/combat/geometry.js';
import { angleBetween } from '../../core/movement/direction.js';

const FULL_TURN = Math.PI * 2;
const QUARTER_TURN = Math.PI / 2;
const ARC_STEP = 12;
const REACH_STEP = 40;
const HALF = 2;

function stepsBetween(from, to, step) {
  const count = Math.max(1, Math.ceil((to - from) / step));
  return Array.from({ length: count }, (unused, index) => [
    from + ((to - from) * index) / count,
    from + ((to - from) * (index + 1)) / count,
  ]);
}

function polarPatches(center, { inner, outer, from, to }) {
  const arcs = stepsBetween(from, to, ARC_STEP / Math.max(outer, 1));
  return stepsBetween(inner, outer, REACH_STEP).flatMap(([near, far]) =>
    arcs.map(([start, end]) => [
      pointAt(center, start, near),
      pointAt(center, start, far),
      pointAt(center, end, far),
      pointAt(center, end, near),
    ]),
  );
}

export function ringPatches({ center, gapAngle, gapHalfAngle }, { inner, outer }) {
  const from = gapAngle + gapHalfAngle;
  return polarPatches(center, { inner, outer, from, to: from + FULL_TURN - gapHalfAngle * HALF });
}

const PATCHES = {
  [AREA_KINDS.circle]: ({ center, radius }) =>
    polarPatches(center, { inner: 0, outer: radius, from: 0, to: FULL_TURN }),
  [AREA_KINDS.ring]: (area) =>
    ringPatches(area, { inner: area.innerRadius, outer: area.outerRadius }),
  [AREA_KINDS.sector]: ({ origin, range, angle, halfAngle }) =>
    polarPatches(origin, {
      inner: 0,
      outer: range,
      from: angle - halfAngle,
      to: angle + halfAngle,
    }),
  [AREA_KINDS.band]: ({ start, end, width }) => {
    const angle = angleBetween(start, end);
    const side = angle + QUARTER_TURN;
    const lanes = stepsBetween(-width / HALF, width / HALF, REACH_STEP);
    return stepsBetween(0, distanceBetween(start, end), REACH_STEP).flatMap(([near, far]) =>
      lanes.map(([left, right]) =>
        [
          [near, left],
          [far, left],
          [far, right],
          [near, right],
        ].map(([along, across]) => pointAt(pointAt(start, angle, along), side, across)),
      ),
    );
  },
};

export function patchesOf(area) {
  return PATCHES[area.kind](area);
}

export function grownArea(area, share) {
  if (area.kind === AREA_KINDS.circle) return { ...area, radius: area.radius * share };
  if (area.kind === AREA_KINDS.sector) return { ...area, range: area.range * share };
  if (area.kind === AREA_KINDS.band) return { ...area, width: area.width * share };
  const { innerRadius, outerRadius } = area;
  return { ...area, outerRadius: innerRadius + (outerRadius - innerRadius) * share };
}
