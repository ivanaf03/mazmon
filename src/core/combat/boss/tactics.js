import { distanceBetween } from '../geometry.js';

const NEUTRAL_FIT = 1;

function isCornered({ x, y }, arena, cornerDistance) {
  const besideX = Math.min(x - arena.left, arena.right - x) <= cornerDistance;
  const besideY = Math.min(y - arena.top, arena.bottom - y) <= cornerDistance;
  return besideX && besideY;
}

function isFavored({ formation }, { player, boss, arena }, rules) {
  const { near, far, cornered } = rules.formations;
  const distance = distanceBetween(player, boss);
  if (distance <= rules.nearDistance && near.includes(formation)) return true;
  if (distance >= rules.farDistance && far.includes(formation)) return true;
  return cornered.includes(formation) && isCornered(player, arena, rules.cornerDistance);
}

export function attackFit({ pattern, moveRange }, situation, rules) {
  if (!pattern) {
    const isInReach = distanceBetween(situation.player, situation.boss) <= moveRange;
    return isInReach ? rules.favoredWeight : rules.outOfReachWeight;
  }
  return isFavored(pattern, situation, rules) ? rules.favoredWeight : NEUTRAL_FIT;
}

function standCost(point, { player, partners, arena }, rules) {
  const { idealDistance, partnerDistance, cornerCost, cornerDistance } = rules;
  const crowding = partners.reduce(
    (cost, partner) => cost + Math.max(0, partnerDistance - distanceBetween(point, partner)),
    0,
  );
  const corner = isCornered(point, arena, cornerDistance) ? cornerCost : 0;
  return Math.abs(distanceBetween(point, player) - idealDistance) + crowding + corner;
}

export function bestStand(points, situation, rules) {
  return points
    .map((point) => ({ point, cost: standCost(point, situation, rules) }))
    .reduce((best, entry) => (!best || entry.cost < best.cost ? entry : best), null)?.point;
}
