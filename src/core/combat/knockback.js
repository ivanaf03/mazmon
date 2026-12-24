import { directionBetween } from '../movement/direction.js';

export function knockbackVelocity(source, target, speed) {
  const direction = directionBetween(source, target);
  return { x: direction.x * speed, y: direction.y * speed };
}
