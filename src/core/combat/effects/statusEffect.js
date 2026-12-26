import { COMBAT_EVENTS } from '../events.js';
import { scaleEffect } from './scaleEffect.js';

export const statusEffect = {
  on: COMBAT_EVENTS.hit,
  apply({ chance = 1, ...effect }, hit) {
    if (chance < 1 && hit.roll() >= chance) return [];
    return [
      { kind: 'applyStatus', targetId: hit.target.id, effect: scaleEffect(effect, hit.growth) },
    ];
  },
};
