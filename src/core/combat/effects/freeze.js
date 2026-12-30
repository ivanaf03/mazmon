import { COMBAT_EVENTS } from '../events.js';

export const freeze = {
  on: COMBAT_EVENTS.hit,
  apply({ hits, windowMs, restMs, ...effect }, { target }) {
    const { slow, thaw, chill } = target.combatant.statuses;
    if (!slow || thaw) return [];
    const landed = (chill?.hits ?? 0) + 1;
    const isFrozen = landed >= hits;
    const count = { id: 'chill', durationMs: windowMs, hits: isFrozen ? 0 : landed };
    const rest = { id: 'thaw', durationMs: effect.durationMs + restMs };
    const statuses = isFrozen ? [count, effect, rest] : [count];
    return statuses.map((status) => ({
      kind: 'applyStatus',
      targetId: target.id,
      effect: status,
    }));
  },
};
