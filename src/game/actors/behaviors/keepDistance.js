import { angleBetween, directionBetween } from '../../../core/movement/direction.js';
import { feetOf } from '../../rooms/navigator.js';
import { STILL, atPace } from './pace.js';
import { createReachCheck } from './reach.js';

function spacingMove(actor, target, distance, { preferred, tolerance }) {
  const toward = directionBetween(actor, target);
  if (distance > preferred + tolerance) return toward;
  if (distance < preferred - tolerance) return { x: -toward.x, y: -toward.y };
  return STILL;
}

export function keepDistance(target, plan, spacing) {
  const checkReach = createReachCheck(target, plan);
  const [primaryRule] = plan.rules;

  function moveOf(actor, distance) {
    if (plan.navigator.hasClearShot(actor, target, primaryRule))
      return spacingMove(actor, target, distance, spacing);
    return plan.navigator.moveToward(feetOf(actor), feetOf(target), actor.movementMode);
  }

  return {
    decide(actor) {
      const { distance, attacks } = checkReach(actor);
      return {
        move: atPace(moveOf(actor, distance), spacing.walkPace),
        faceAngle: angleBetween(actor, target),
        aim: target,
        attacks,
      };
    },
  };
}
