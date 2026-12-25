import { distanceBetween } from '../../core/combat/geometry.js';
import { angleBetween, directionBetween } from '../../core/movement/direction.js';

const STILL = Object.freeze({ x: 0, y: 0 });
const NO_ATTACKS = Object.freeze([]);

export function bossBehavior(target, { arrivalDistance }) {
  const route = { destination: null, speedRatio: 0 };

  function moveOf(actor) {
    if (!route.destination || distanceBetween(actor, route.destination) <= arrivalDistance)
      return STILL;
    const direction = directionBetween(actor, route.destination);
    return { x: direction.x * route.speedRatio, y: direction.y * route.speedRatio };
  }

  return {
    roamTo(destination, speedRatio) {
      route.destination = destination;
      route.speedRatio = speedRatio;
    },
    hold() {
      route.destination = null;
    },
    decide(actor) {
      return {
        move: moveOf(actor),
        faceAngle: angleBetween(actor, target),
        aim: target,
        attacks: NO_ATTACKS,
      };
    },
  };
}
