import { chain } from './chain.js';
import { heal } from './heal.js';
import { push } from './push.js';
import { stagger } from './stagger.js';
import { statusEffect } from './statusEffect.js';

export const EFFECT_HANDLERS = Object.freeze({
  burn: statusEffect,
  slow: statusEffect,
  stun: statusEffect,
  paralyze: statusEffect,
  weaken: statusEffect,
  rend: statusEffect,
  stagger,
  push,
  heal,
  chain,
});

export function findUnhandledEffects(attacks) {
  return attacks.flatMap((attack) =>
    attack.effects
      .filter((effect) => !EFFECT_HANDLERS[effect.id])
      .map((effect) => `${attack.id}: ${effect.id}`),
  );
}
