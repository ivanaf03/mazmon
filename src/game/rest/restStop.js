import { createHeldLookup } from '../../core/run/heldItems.js';
import { restTeam } from '../../core/run/restLight.js';
import { fillTemplate, formatPercent } from '../ui/format.js';
import { LIGHT_LOOKS } from './lightLooks.js';
import { createRestLantern } from './restLantern.js';

export const REST_CINEMATIC_SCENE = 'RestCinematic';
const FULL_PERCENT = 100;

export function createRestStop(scene, { flow, squad, pokedex, balance, text, room, effects }) {
  const light = flow.restLight();
  const { healingOf } = createHeldLookup(pokedex, balance.formulas);
  const lantern = createRestLantern(scene, {
    room,
    visitor: squad.fighter.actor,
    light,
    look: LIGHT_LOOKS[light.id],
    effects,
    interactDistance: balance.rest.interactDistance,
    describe: () =>
      fillTemplate(text.rest.prompt, {
        light: text.rest.lights[light.id].name,
        percent: formatPercent(light.healRatio * FULL_PERCENT, text),
      }),
  });
  if (!flow.isRestUsed()) lantern.turnOn();

  function finish() {
    scene.scene.resume();
    lantern.turnOff();
    effects.heal(squad.fighter.actor);
  }

  return {
    update: (actor) => lantern.update(actor),
    use() {
      if (!lantern.isNear(squad.fighter.actor)) return;
      const before = squad.team().members;
      squad.apply((team) => restTeam(team, light, healingOf));
      flow.recordRest();
      scene.scene.pause();
      scene.scene.launch(REST_CINEMATIC_SCENE, {
        light,
        before,
        after: squad.team().members,
        onClose: finish,
      });
    },
  };
}
