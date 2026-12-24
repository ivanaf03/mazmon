import { COMBAT_EVENTS } from '../events.js';

export const chain = {
  on: COMBAT_EVENTS.hit,
  apply(effect, hit) {
    if (hit.chained) return [];
    return [
      {
        kind: 'chain',
        attackerId: hit.attacker.id,
        fromId: hit.target.id,
        targets: effect.targets,
        radius: effect.radius,
        amount: Math.max(1, Math.round(hit.damage.amount * effect.damageRatio)),
        attack: hit.attack,
      },
    ];
  },
};
