export function knockbackVelocity(source, target, speed) {
  const deltaX = target.x - source.x;
  const deltaY = target.y - source.y;
  const length = Math.hypot(deltaX, deltaY);
  if (length === 0) return { x: 0, y: 0 };
  return { x: (deltaX / length) * speed, y: (deltaY / length) * speed };
}
