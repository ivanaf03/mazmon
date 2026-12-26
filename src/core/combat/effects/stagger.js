import { COMBAT_EVENTS } from '../events.js';

export const stagger = {
  on: COMBAT_EVENTS.hit,
  apply: (effect, hit) => [{ kind: 'stagger', targetId: hit.target.id, effect }],
};
