import { angleBetween, directionBetween } from '../../../core/movement/direction.js';
import { feetOf } from '../../rooms/navigator.js';
import { createReachCheck } from './reach.js';

const STILL = Object.freeze({ x: 0, y: 0 });

function spacingMove(actor, target, distance, { preferred, tolerance }) {
  const toward = directionBetween(actor, target);
  if (distance > preferred + tolerance) return toward;
  if (distance < preferred - tolerance) return { x: -toward.x, y: -toward.y };
  return STILL;
}

export function keepDistance(target, plan, spacing) {
  const checkReach = createReachCheck(target, plan);
  const [primaryRule] = plan.rules;
  return {
    decide(actor) {
      const { distance, attacks } = checkReach(actor);
      const hasClearShot = plan.navigator.hasClearShot(actor, target, primaryRule);
      return {
        move: hasClearShot
          ? spacingMove(actor, target, distance, spacing)
          : plan.navigator.moveToward(feetOf(actor), feetOf(target), actor.movementMode),
        faceAngle: angleBetween(actor, target),
        aim: target,
        attacks,
      };
    },
  };
}
