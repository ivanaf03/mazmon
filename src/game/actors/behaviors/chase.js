import { angleBetween, directionBetween } from '../../../core/movement/direction.js';

export function chase(target) {
  return {
    decide(actor) {
      return {
        move: directionBetween(actor, target),
        faceAngle: angleBetween(actor, target),
        attack: false,
      };
    },
  };
}
