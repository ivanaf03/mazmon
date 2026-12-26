import { distanceBetween } from '../../core/combat/geometry.js';
import { angleBetween, directionBetween } from '../../core/movement/direction.js';

const STILL = Object.freeze({ x: 0, y: 0 });
const NO_ATTACKS = Object.freeze([]);

export function bossBehavior(target, { arrivalDistance }, dodge = null) {
  const route = { destination: null, speedRatio: 0 };

  function isSettled(actor) {
    return !route.destination || distanceBetween(actor, route.destination) <= arrivalDistance;
  }

  function moveOf(actor) {
    const dodging = route.destination && dodge?.moveOf(actor);
    if (dodging) return dodging;
    if (isSettled(actor)) return STILL;
    const direction = directionBetween(actor, route.destination);
    return { x: direction.x * route.speedRatio, y: direction.y * route.speedRatio };
  }

  return {
    isSettled,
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
