const FULL_TURN = Math.PI * 2;
const DOWN_ANGLE = Math.PI / 2;

export function angleBetween(from, to) {
  return Math.atan2(to.y - from.y, to.x - from.x);
}

export function directionBetween(from, to) {
  const deltaX = to.x - from.x;
  const deltaY = to.y - from.y;
  const length = Math.hypot(deltaX, deltaY);
  if (length === 0) return { x: 0, y: 0 };
  return { x: deltaX / length, y: deltaY / length };
}

export function angleToFacing(angle, directions) {
  const sector = FULL_TURN / directions;
  const steps = Math.round((DOWN_ANGLE - angle) / sector);
  const row = ((steps % directions) + directions) % directions;
  return { row, flipX: directions === 1 && Math.cos(angle) < 0 };
}
