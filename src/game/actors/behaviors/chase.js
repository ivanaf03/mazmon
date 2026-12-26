import { angleBetween } from '../../../core/movement/direction.js';
import { feetOf } from '../../rooms/navigator.js';
import { createReachCheck } from './reach.js';

export function chase(target, plan) {
  const checkReach = createReachCheck(target, plan);
  return {
    decide(actor) {
      return {
        move: plan.navigator.moveToward(feetOf(actor), feetOf(target), actor.movementMode),
        faceAngle: angleBetween(actor, target),
        aim: target,
        attacks: checkReach(actor).attacks,
      };
    },
  };
}
