import Phaser from 'phaser';
import { angleBetween } from '../../core/movement/direction.js';

export function positionOf(fighter) {
  return { x: fighter.actor.x, y: fighter.actor.y };
}

export function sectorToward(fighter, aim, { range, degrees }) {
  const origin = positionOf(fighter);
  return {
    origin,
    angle: angleBetween(origin, aim),
    halfAngle: Phaser.Math.DegToRad(degrees) / 2,
    range,
  };
}

export function canReach(kit, from, foe, attack) {
  return foe.alive && kit.terrain.hasClearShot(from, foe.actor, attack.obstacles);
}

export function strikeFoesWhere(
  kit,
  { fighter, attack },
  { contains, from = positionOf(fighter) },
) {
  const origin = positionOf(fighter);
  for (const foe of kit.foesOf(fighter)) {
    if (contains(foe.actor) && canReach(kit, from, foe, attack))
      kit.strike(fighter, foe, attack, origin);
  }
}

export function styleFor(kit, attack, alpha) {
  return { color: kit.colorOf(attack.type), alpha, lineWidth: kit.visuals.lineWidth };
}
