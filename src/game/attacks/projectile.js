import Phaser from 'phaser';
import { angleBetween } from '../../core/movement/direction.js';
import { drawAimLine } from './drawing.js';
import { positionOf } from './targeting.js';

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
    outline(graphics, fighter, attack, aim, style) {
      const origin = positionOf(fighter);
      const angle = angleBetween(origin, aim);
      fanAngles(angle, attack.settings).forEach((lineAngle) =>
        drawAimLine(graphics, origin, { angle: lineAngle, length: attack.range }, style),
      );
    },
    shoot(fighter, attack, angles) {
      angles.forEach((angle) => projectiles.launch(fighter, attack, angle, attack.settings));
    },
    update: projectiles.update,
    clearFrom: projectiles.releaseFrom,
  };
}
