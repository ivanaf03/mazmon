import Phaser from 'phaser';
import { angleBetween } from '../../core/movement/direction.js';

function fanAngles(baseAngle, { count, spreadDegrees }) {
  if (count === 1) return [baseAngle];
  const spread = Phaser.Math.DegToRad(spreadDegrees);
  return Array.from(
    { length: count },
    (unused, index) => baseAngle - spread / 2 + (spread * index) / (count - 1),
  );
}

export function createProjectileShape(kit) {
  const projectiles = kit.createProjectiles(kit.visuals.pools.projectiles);
  return {
    animation: 'shoot',
    perform(fighter, attack, aim) {
      const baseAngle = angleBetween(fighter.actor, aim);
      for (const angle of fanAngles(baseAngle, attack.settings)) {
        projectiles.launch(fighter, attack, angle, attack.settings);
      }
    },
    shoot(fighter, attack, angles) {
      angles.forEach((angle) => projectiles.launch(fighter, attack, angle, attack.settings));
    },
    update: projectiles.update,
    clearFrom: projectiles.releaseFrom,
  };
}
