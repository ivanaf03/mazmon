import { angleBetween } from '../../../core/movement/direction.js';

export function playerControl(controls, camera) {
  return {
    decide(actor) {
      const intents = controls.read(camera);
      return {
        move: intents.move,
        faceAngle: angleBetween(actor, intents.aim),
        attack: intents.attack,
        aim: intents.aim,
      };
    },
  };
}
