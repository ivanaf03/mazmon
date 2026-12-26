import { matchupOf } from './effectiveness.js';
import { applyModifiers } from './modifiers.js';
import { rawDamage } from './stats.js';

export function contactDamage(power, attacker, formulas) {
  return Math.round(rawDamage(power, attacker, formulas));
}

function rollCritical(critChance, critical, roll) {
  const isCritical = roll() < (critChance ?? critical.chance);
  return { isCritical, multiplier: isCritical ? critical.multiplier : 1 };
}

export function calculateDamage(hit, rules, roll) {
  const { power, attacker, attackType, defenderTypes, critChance, modifiers = [] } = hit;
  const base = rawDamage(power, attacker, rules.formulas);
  const matchup = matchupOf(rules.typeChart, attackType, defenderTypes);
  const typed = base * rules.typeMultipliers[matchup];
  const critical = rollCritical(critChance, rules.critical, roll);
  const modified = applyModifiers(typed * critical.multiplier, modifiers);
  const amount = Math.max(rules.minimumDamage, Math.floor(modified + roll()));
  return { amount, matchup, critical: critical.isCritical };
}
