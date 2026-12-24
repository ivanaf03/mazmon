import { distanceBetween } from '../../../core/combat/geometry.js';

export function createReachCheck(target, reaches) {
  const attacks = reaches.map(() => false);
  return (actor) => {
    const distance = distanceBetween(actor, target);
    reaches.forEach((reach, index) => {
      attacks[index] = target.active && distance <= reach;
    });
    return { distance, attacks };
  };
}
