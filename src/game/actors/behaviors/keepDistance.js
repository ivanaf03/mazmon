import { MOVEMENT_MODES } from '../../../core/movement/movementMode.js';
import { angleBetween, directionBetween } from '../../../core/movement/direction.js';
import { feetOf } from '../../rooms/navigator.js';
import { STILL, atPace } from './pace.js';
import { createReachCheck } from './reach.js';

const LOOKAHEAD = 8;

function spacingMove(actor, target, distance, { preferred, tolerance }) {
  const toward = directionBetween(actor, target);
  if (distance > preferred + tolerance) return toward;
  if (distance < preferred - tolerance) return { x: -toward.x, y: -toward.y };
  return STILL;
}

export function keepDistance(target, plan, spacing) {
  const checkReach = createReachCheck(target, plan);
  const [primaryRule] = plan.rules;

  function backsIntoWall(actor, distance, move) {
    if (actor.movementMode !== MOVEMENT_MODES.phase || distance >= spacing.preferred) return false;
    const feet = feetOf(actor);
    const ahead = { x: feet.x + move.x * LOOKAHEAD, y: feet.y + move.y * LOOKAHEAD };
    return plan.navigator.isInsideWall(ahead);
  }

  function moveOf(actor, distance) {
    const feet = feetOf(actor);
    const canShoot =
      !plan.navigator.isInsideWall(feet) && plan.navigator.hasClearShot(actor, target, primaryRule);
    if (!canShoot) return plan.navigator.moveToward(feet, feetOf(target), actor.movementMode);
    const move = spacingMove(actor, target, distance, spacing);
    return backsIntoWall(actor, distance, move) ? STILL : move;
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
