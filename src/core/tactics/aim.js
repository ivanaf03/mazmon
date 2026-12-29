const MS_PER_SECOND = 1000;
const DASH_SHAPE = 'dash';

export function flightMsOf({ shape, range, settings }, distance) {
  if (shape === DASH_SHAPE) return settings.durationMs;
  if (settings.speed) return (Math.min(distance, range) / settings.speed) * MS_PER_SECOND;
  return settings.flightMs ?? 0;
}

export function leadPoint(target, velocity, { delayMs, ratio, maxDistance }) {
  const seconds = (delayMs * ratio) / MS_PER_SECOND;
  const offset = { x: velocity.x * seconds, y: velocity.y * seconds };
  const length = Math.hypot(offset.x, offset.y);
  const scale = length > maxDistance ? maxDistance / length : 1;
  return { x: target.x + offset.x * scale, y: target.y + offset.y * scale };
}
