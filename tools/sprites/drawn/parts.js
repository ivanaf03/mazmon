const LIMB_STEP = 0.8;
const NO_TURN = [0, 0, 0];

function mirrorPoint([x, y, z]) {
  return [-x, y, z];
}

function mirrorTurn([x, y, z]) {
  return [x, -y, -z];
}

function bothSides(both, build) {
  return both ? [build(1), build(-1)].flat() : build(0);
}

export function ball(group, color, center, radii, options = {}) {
  const { both = false, turn = NO_TURN, paint = [] } = options;
  return bothSides(both, (side) => [
    {
      group,
      side,
      piece: Symbol(group),
      color,
      radii,
      paint,
      center: side < 0 ? mirrorPoint(center) : center,
      turn: side < 0 ? mirrorTurn(turn) : turn,
    },
  ]);
}

export function box(group, color, center, radii, options = {}) {
  return ball(group, color, center, radii, options).map((part) => ({ ...part, isBox: true }));
}

function sweep(from, to, [startRadius, endRadius]) {
  const length = Math.hypot(...to.map((value, axis) => value - from[axis]));
  const steps = Math.max(1, Math.ceil(length / LIMB_STEP));
  return Array.from({ length: steps + 1 }, (unused, step) => {
    const progress = step / steps;
    const radius = startRadius + (endRadius - startRadius) * progress;
    const center = from.map((value, axis) => value + (to[axis] - value) * progress);
    return { center, radii: [radius, radius, radius] };
  });
}

export function limb(group, color, points, radii, options = {}) {
  const { both = false } = options;
  const segments = points.length - 1;
  const radiusAt = (index) => radii[0] + ((radii[1] - radii[0]) * index) / segments;
  return bothSides(both, (side) => {
    const piece = Symbol(group);
    return points.slice(1).flatMap((to, index) =>
      sweep(points[index], to, [radiusAt(index), radiusAt(index + 1)]).map((sphere) => ({
        ...sphere,
        group,
        side,
        piece,
        color,
        paint: [],
        turn: NO_TURN,
        center: side < 0 ? mirrorPoint(sphere.center) : sphere.center,
      })),
    );
  });
}

function reversed(rows) {
  return rows.map((row) => [...row].reverse().join(''));
}

function surfacePoint({ center, radii }, direction) {
  const length = Math.hypot(...direction);
  return center.map((value, axis) => value + (direction[axis] / length) * radii[axis]);
}

export function mark(skull, direction, rows, options = {}) {
  const { both = false, group = 'head' } = options;
  return bothSides(both, (side) => {
    const outward = side < 0 ? mirrorPoint(direction) : direction;
    const point = surfacePoint(skull, direction);
    const center = side < 0 ? mirrorPoint(point) : point;
    return [{ group, side, outward, center, rows: side < 0 ? reversed(rows) : rows }];
  });
}

export function eyes(skull, direction, rows, options = {}) {
  return mark(skull, direction, rows, { ...options, both: true });
}
