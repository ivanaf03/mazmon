import { angleBetween, directionBetween } from '../../../core/movement/direction.js';
import { createReachCheck } from './reach.js';

const STILL = Object.freeze({ x: 0, y: 0 });

function moveFor(actor, target, distance, { preferred, tolerance }) {
  const toward = directionBetween(actor, target);
  if (distance > preferred + tolerance) return toward;
  if (distance < preferred - tolerance) return { x: -toward.x, y: -toward.y };
  return STILL;
}

export function keepDistance(target, reaches, spacing) {
  const checkReach = createReachCheck(target, reaches);
  return {
    decide(actor) {
      const { distance, attacks } = checkReach(actor);
      return {
        move: moveFor(actor, target, distance, spacing),
        faceAngle: angleBetween(actor, target),
        aim: target,
        attacks,
      };
    },
  };
}
