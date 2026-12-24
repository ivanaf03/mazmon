import { angleBetween, directionBetween } from '../../../core/movement/direction.js';
import { createReachCheck } from './reach.js';

export function chase(target, reaches) {
  const checkReach = createReachCheck(target, reaches);
  return {
    decide(actor) {
      return {
        move: directionBetween(actor, target),
        faceAngle: angleBetween(actor, target),
        aim: target,
        attacks: checkReach(actor).attacks,
      };
    },
  };
}
