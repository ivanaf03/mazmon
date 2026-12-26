import { angleBetween } from '../../core/movement/direction.js';
import { fanAngles } from './fan.js';

export function createProjectileShape(kit) {
  const projectiles = kit.createProjectiles(kit.visuals.pools.projectiles);
  return {
    animation: 'shoot',
    perform(fighter, attack, aim) {
      const baseAngle = angleBetween(fighter.actor, aim);
      for (const angle of fanAngles(baseAngle, attack.settings))
        projectiles.launch(fighter, attack, { angle });
    },
    shoot(fighter, attack, launches) {
      launches.forEach((launch) => projectiles.launch(fighter, attack, launch));
    },
    isActive: projectiles.isActive,
    update: projectiles.update,
    clearFrom: projectiles.releaseFrom,
  };
}
