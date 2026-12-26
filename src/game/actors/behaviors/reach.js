import { distanceBetween } from '../../../core/combat/geometry.js';
import { feetOf } from '../../rooms/navigator.js';

export function createReachCheck(target, { reaches, rules, navigator }) {
  const attacks = reaches.map(() => false);
  return (actor) => {
    const distance = distanceBetween(actor, target);
    const canShoot = target.active && !navigator.isInsideWall(feetOf(actor));
    reaches.forEach((reach, index) => {
      const inReach = canShoot && distance <= reach;
      attacks[index] = inReach && navigator.hasClearShot(actor, target, rules[index]);
    });
    return { distance, attacks };
  };
}
