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

function minimumIntervalMs({ cooldownMs, settings }) {
  const { maxActive, zone, flightMs } = settings;
  if (maxActive === undefined) return cooldownMs;
  return Math.max(cooldownMs, (flightMs + zone.durationMs) / maxActive);
}

function preyFactor({ settings }) {
  if (!settings.web) return 1;
  return 1 + (settings.web.preyMultiplier - 1) * balance.dpsCheck.preyShare;
}

export function damagePerUse(attack, attacker) {
  const hit = rawDamage(attack.power, attacker, balance.formulas);
  const zone = zoneDamagePerUse(attack) * levelGrowth(attacker.level, balance.formulas);
  return hit * attack.expectedHits * criticalFactor(attack) * preyFactor(attack) + zone;
}

export function attackDps(attack, attacker) {
  const perUse = damagePerUse(attack, attacker);
  const status = statusDps(attack) * levelGrowth(attacker.level, balance.formulas);
  return (perUse * MS_PER_SECOND) / minimumIntervalMs(attack) + status;
}
