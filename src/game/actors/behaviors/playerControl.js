import { angleBetween } from '../../../core/movement/direction.js';

export function playerControl(controls, camera) {
  const attacks = [false, false];
  return {
    decide(actor) {
      const intents = controls.read(camera, actor);
      attacks[0] = intents.primary;
      attacks[1] = intents.secondary;
      return {
        move: intents.move,
        faceAngle: angleBetween(actor, intents.aim),
        aim: intents.aim,
        attacks,
      };
    },
  };
}
