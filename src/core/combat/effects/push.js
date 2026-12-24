import { COMBAT_EVENTS } from '../events.js';

export const push = {
  on: COMBAT_EVENTS.hit,
  apply: (effect, hit) => [
    {
      kind: 'push',
      targetId: hit.target.id,
      origin: hit.origin,
      speed: effect.speed,
      durationMs: effect.durationMs,
    },
  ],
};
