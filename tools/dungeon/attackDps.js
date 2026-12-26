import { balance } from '../../src/content/balance.js';
import { rawDamage } from '../../src/core/combat/damage.js';

const MS_PER_SECOND = 1000;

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

export function damagePerUse(attack, attackRating) {
  const hit = rawDamage(attack.power, attackRating, balance.formulas);
  return hit * attack.expectedHits * criticalFactor(attack) + zoneDamagePerUse(attack);
}

export function attackDps(attack, attackRating) {
  const perUse = damagePerUse(attack, attackRating);
  return (perUse * MS_PER_SECOND) / attack.cooldownMs + statusDps(attack);
}
