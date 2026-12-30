import { balance } from '../../src/content/balance.js';
import { finisherAttack } from '../../src/core/combat/finisher.js';
import { volleyOf } from '../../src/core/combat/volley.js';
import { levelGrowth, rawDamage } from '../../src/core/combat/stats.js';

const MS_PER_SECOND = 1000;
const REND_EFFECT = 'rend';
const WEBBED_EFFECT = 'webbed';

function criticalFactor(attack) {
  const { chance, multiplier } = balance.combat.critical;
  return 1 + (attack.critChance ?? chance) * (multiplier - 1);
}

function stacksPerUse({ expectedHits, settings: { zone } }) {
  const zoneTicks = zone ? Math.floor(zone.durationMs / zone.tickMs) : 0;
  return expectedHits * (1 + zoneTicks);
}

function effectDps({ power, tickMs, maxStacks, burstMultiplier }, attack) {
  const fullDps = (power * MS_PER_SECOND) / tickMs;
  if (maxStacks === undefined) return fullDps;
  const fillMs = (attack.cooldownMs * maxStacks) / stacksPerUse(attack);
  return fullDps / 2 + (power * burstMultiplier * MS_PER_SECOND) / fillMs;
}

function statusDps(attack) {
  return attack.effects
    .filter((effect) => effect.tickMs)
    .reduce((sum, effect) => sum + effectDps(effect, attack), 0);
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

function webbedFactor({ settings: { web } }) {
  return web?.effects.find(({ id }) => id === WEBBED_EFFECT)?.vulnerabilityMultiplier ?? 1;
}

function flightFactor({ settings: { flightMultiplier = 1 } }) {
  return 1 + (flightMultiplier - 1) * balance.dpsCheck.flightShare;
}

function damageFactor(attack) {
  const factors = [
    criticalFactor,
    executeFactor,
    rendFactor,
    weaknessFactor,
    webbedFactor,
    flightFactor,
  ];
  return factors.reduce((total, factorOf) => total * factorOf(attack), 1);
}

function hitDamage(attack, attacker) {
  return rawDamage(attack.power, attacker, balance.formulas) * damageFactor(attack);
}

function volleyHit(attack, attacker) {
  if (!attack.settings.leadShot) return hitDamage(attack, attacker);
  const shots = volleyOf(attack);
  return shots.reduce((sum, shot) => sum + hitDamage(shot, attacker), 0) / shots.length;
}

function averageHit(attack, attacker) {
  const hit = volleyHit(attack, attacker);
  if (!attack.finisher) return hit;
  const { every } = attack.finisher;
  return (hit * (every - 1) + averageHit(finisherAttack(attack), attacker)) / every;
}

export function damagePerUse(attack, attacker) {
  return averageHit(attack, attacker) * attack.expectedHits;
}

export function attackDps(attack, attacker) {
  const perUse = damagePerUse(attack, attacker);
  const status = statusDps(attack) * levelGrowth(attacker.level, balance.formulas);
  return (perUse * MS_PER_SECOND) / attack.cooldownMs + status;
}
