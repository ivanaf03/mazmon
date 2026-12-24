import { distanceBetween } from '../../../core/combat/geometry.js';

export function createReachCheck(target, { reaches, rules, navigator }) {
  const attacks = reaches.map(() => false);
  return (actor) => {
    const distance = distanceBetween(actor, target);
    reaches.forEach((reach, index) => {
      const inReach = target.active && distance <= reach;
      attacks[index] = inReach && navigator.hasClearShot(actor, target, rules[index]);
    });
    return { distance, attacks };
  };
}
