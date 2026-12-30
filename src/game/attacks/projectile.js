import { volleyOf } from '../../core/combat/volley.js';
import { angleBetween } from '../../core/movement/direction.js';
import { fanAngles } from './fan.js';

export function createProjectileShape(kit) {
  const projectiles = kit.createProjectiles(kit.visuals.pools.projectiles);
  return {
    animation: 'shoot',
    perform(fighter, attack, aim) {
      const baseAngle = angleBetween(fighter.actor, aim);
      const angles = fanAngles(baseAngle, attack.settings);
      volleyOf(attack).forEach((shot, index) =>
        projectiles.launch(fighter, shot, { angle: angles[index] }),
      );
    },
    shoot(fighter, attack, launches) {
      launches.forEach((launch) => projectiles.launch(fighter, attack, launch));
    },
    update: projectiles.update,
    clearFrom: projectiles.releaseFrom,
  };
}
