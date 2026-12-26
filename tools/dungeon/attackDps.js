import { balance } from '../../src/content/balance.js';
import { levelGrowth, rawDamage } from '../../src/core/combat/stats.js';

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

export function damagePerUse(attack, attacker) {
  const hit = rawDamage(attack.power, attacker, balance.formulas);
  const zone = zoneDamagePerUse(attack) * levelGrowth(attacker.level, balance.formulas);
  return hit * attack.expectedHits * criticalFactor(attack) + zone;
}

export function attackDps(attack, attacker) {
  const perUse = damagePerUse(attack, attacker);
  const status = statusDps(attack) * levelGrowth(attacker.level, balance.formulas);
  return (perUse * MS_PER_SECOND) / attack.cooldownMs + status;
}
