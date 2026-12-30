import { chain } from './chain.js';
import { freeze } from './freeze.js';
import { heal } from './heal.js';
import { brace, evade } from './protection.js';
import { push } from './push.js';
import { rampage } from './rampage.js';
import { stagger } from './stagger.js';
import { statusEffect } from './statusEffect.js';

export const EFFECT_HANDLERS = Object.freeze({
  burn: statusEffect,
  toxin: statusEffect,
  slow: statusEffect,
  stun: statusEffect,
  paralyze: statusEffect,
  weaken: statusEffect,
  rend: statusEffect,
  webbed: statusEffect,
  freeze,
  stagger,
  push,
  heal,
  chain,
  evade,
  brace,
  rampage,
});

export function findUnhandledEffects(attacks) {
  return attacks.flatMap((attack) =>
    attack.effects
      .filter((effect) => !EFFECT_HANDLERS[effect.id])
      .map((effect) => `${attack.id}: ${effect.id}`),
  );
}
