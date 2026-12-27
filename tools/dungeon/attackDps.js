import { balance } from '../../src/content/balance.js';
import { finisherAttack } from '../../src/core/combat/finisher.js';
import { levelGrowth, rawDamage } from '../../src/core/combat/stats.js';

const MS_PER_SECOND = 1000;
const REND_EFFECT = 'rend';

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

function executeFactor({ execute }) {
  if (!execute) return 1;
  const { healthRatio, damageMultiplier } = execute;
  return 1 / (1 - healthRatio + healthRatio / damageMultiplier);
}

function rendFactor({ effects }) {
  return effects.find(({ id }) => id === REND_EFFECT)?.damageTakenMultiplier ?? 1;
}

function weaknessFactor({ matchesWeakness }) {
  return matchesWeakness ? balance.typeMultipliers.effective : 1;
}

function preyFactor({ settings }) {
  if (!settings.web) return 1;
  return 1 + (settings.web.preyMultiplier - 1) * balance.dpsCheck.preyShare;
}

function damageFactor(attack) {
  const factors = [criticalFactor, executeFactor, rendFactor, weaknessFactor, preyFactor];
  return factors.reduce((total, factorOf) => total * factorOf(attack), 1);
}

function averageHit(attack, attacker) {
  const hit = rawDamage(attack.power, attacker, balance.formulas) * damageFactor(attack);
  if (!attack.finisher) return hit;
  const { every } = attack.finisher;
  return (hit * (every - 1) + averageHit(finisherAttack(attack), attacker)) / every;
}

export function damagePerUse(attack, attacker) {
  const zone = zoneDamagePerUse(attack) * levelGrowth(attacker.level, balance.formulas);
  return averageHit(attack, attacker) * attack.expectedHits + zone;
}

export function attackDps(attack, attacker) {
  const perUse = damagePerUse(attack, attacker);
  const status = statusDps(attack) * levelGrowth(attacker.level, balance.formulas);
  return (perUse * MS_PER_SECOND) / minimumIntervalMs(attack) + status;
}
