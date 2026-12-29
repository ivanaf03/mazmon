import { COMBAT_EVENTS } from '../events.js';

export const freeze = {
  on: COMBAT_EVENTS.hit,
  apply({ restMs, ...effect }, { target }) {
    const { slow, thaw } = target.combatant.statuses;
    if (!slow || thaw) return [];
    const rest = { id: 'thaw', durationMs: effect.durationMs + restMs };
    return [effect, rest].map((status) => ({
      kind: 'applyStatus',
      targetId: target.id,
      effect: status,
    }));
  },
};
