const FULL_TURN = Math.PI * 2;
const HALF_TURN = Math.PI;

export function polar(angle, distance) {
  return [Math.cos(angle) * distance, Math.sin(angle) * distance];
}

export function rotated(x, y, angle) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return [x * cos + y * sin, y * cos - x * sin];
}

export function insidePolygon(points, x, y) {
  let inside = false;
  points.forEach(([ax, ay], index) => {
    const [bx, by] = points[(index + points.length - 1) % points.length];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  });
  return inside;
}

export function distanceToStroke(points, x, y) {
  const distances = points.slice(1).map(([bx, by], index) => {
    const [ax, ay] = points[index];
    const length = (bx - ax) ** 2 + (by - ay) ** 2;
    const share = length === 0 ? 0 : ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / length;
    const along = Math.min(1, Math.max(0, share));
    return Math.hypot(x - ax - (bx - ax) * along, y - ay - (by - ay) * along);
  });
  return Math.min(...distances);
}

export function starPoints({ spikes, outer, inner, angle = 0 }) {
  return Array.from({ length: spikes * 2 }, (unused, index) =>
    polar(angle + (index * HALF_TURN) / spikes, index % 2 === 0 ? outer : inner),
  );
}

export function ringPoints(distances, angle = 0) {
  return distances.map((distance, index) =>
    polar(angle + (FULL_TURN * index) / distances.length, distance),
  );
}

export function insideHeart(x, y, size) {
  const side = Math.abs(x);
  const lobe = size * 0.55;
  if (Math.hypot(side - lobe * 0.9, y + size * 0.35) <= lobe) return true;
  return y > -size * 0.35 && side <= (size * 0.95 - y) * 0.8 && side < size;
}

export function wrap(value, size) {
  return ((value % size) + size) % size;
}
