import { angleBetween } from '../../core/movement/direction.js';
import { fanAngles } from './fan.js';

export function createProjectileShape(kit) {
  const projectiles = kit.createProjectiles(kit.visuals.pools.projectiles);
  return {
    animation: 'shoot',
    perform(fighter, attack, aim) {
      const baseAngle = angleBetween(fighter.actor, aim);
      const angles = fanAngles(baseAngle, attack.settings);
      const aimedIndex = Math.floor(angles.length / 2);
      angles.forEach((angle, index) =>
        projectiles.launch(fighter, attack, { angle, canHome: index === aimedIndex }),
      );
    },
    shoot(fighter, attack, launches) {
      launches.forEach((launch) => projectiles.launch(fighter, attack, launch));
    },
    update: projectiles.update,
    clearFrom: projectiles.releaseFrom,
  };
}
