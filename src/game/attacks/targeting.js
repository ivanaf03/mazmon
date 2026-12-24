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

export function strikeFoesWhere(kit, fighter, attack, isInside) {
  const origin = positionOf(fighter);
  for (const foe of kit.foesOf(fighter)) {
    if (foe.alive && isInside(foe.actor)) kit.strike(fighter, foe, attack, origin);
  }
}

export function styleFor(kit, attack, alpha) {
  return { color: kit.colorOf(attack.type), alpha, lineWidth: kit.visuals.lineWidth };
}
