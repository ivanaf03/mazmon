import { balance } from '../../src/content/balance.js';
import { rawDamage } from '../../src/core/combat/damage.js';

const MS_PER_SECOND = 1000;
const SINGLE_HIT = 1;

const HITS_PER_USE = {
  projectile: (attack) => attack.settings.count,
  stream: (attack) => attack.settings.droplets,
};

function hitsPerUse(attack) {
  return HITS_PER_USE[attack.shape]?.(attack) ?? SINGLE_HIT;
}

function criticalFactor(attack) {
  const { chance, multiplier } = balance.combat.critical;
  return 1 + (attack.critChance ?? chance) * (multiplier - 1);
}

function statusDps(attack) {
  return attack.effects
    .filter((effect) => effect.tickMs)
    .reduce((sum, effect) => sum + (effect.power * MS_PER_SECOND) / effect.tickMs, 0);
}

function zoneDamagePerUse(attack) {
  const zone = attack.settings.zone;
  if (!zone) return 0;
  return Math.floor(zone.durationMs / zone.tickMs) * zone.power;
}

export function attackDps(attack, attackRating) {
  const hit = rawDamage(attack.power, attackRating, balance.formulas);
  const perUse = hit * hitsPerUse(attack) * criticalFactor(attack) + zoneDamagePerUse(attack);
  return (perUse * MS_PER_SECOND) / attack.cooldownMs + statusDps(attack);
}
