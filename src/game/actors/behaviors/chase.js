import { angleBetween } from '../../../core/movement/direction.js';
import { feetOf } from '../../rooms/navigator.js';
import { STILL, atPace } from './pace.js';
import { createReachCheck } from './reach.js';

export function chase(target, plan, { walkPace, waitingDistance }) {
  const checkReach = createReachCheck(target, plan);

  function moveOf(actor, distance) {
    if (!actor.charging && distance <= waitingDistance) return STILL;
    const move = plan.navigator.moveToward(feetOf(actor), feetOf(target), actor.movementMode);
    return actor.charging ? move : atPace(move, walkPace);
  }

  return {
    decide(actor) {
      const { distance, attacks } = checkReach(actor);
      return {
        move: moveOf(actor, distance),
        faceAngle: angleBetween(actor, target),
        aim: target,
        attacks,
      };
    },
  };
}
