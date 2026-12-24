import { COMBAT_EVENTS } from '../events.js';

export const heal = {
  on: COMBAT_EVENTS.hit,
  apply(effect, hit) {
    const amount = Math.round(hit.damage.amount * effect.ratio);
    if (amount === 0) return [];
    return [{ kind: 'heal', targetId: hit.attacker.id, amount }];
  },
};
