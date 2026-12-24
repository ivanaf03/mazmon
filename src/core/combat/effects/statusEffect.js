import { COMBAT_EVENTS } from '../events.js';

export const statusEffect = {
  on: COMBAT_EVENTS.hit,
  apply: (effect, hit) => [{ kind: 'applyStatus', targetId: hit.target.id, effect }],
};
