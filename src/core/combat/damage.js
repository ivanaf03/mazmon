import { matchupOf } from './effectiveness.js';
import { applyModifiers } from './modifiers.js';

export function rawDamage(power, attack, formulas) {
  const { base, perAttack, ratingScale } = formulas.damage;
  return power * (base + (perAttack * attack) / ratingScale);
}

export function contactDamage(power, attack, formulas) {
  return Math.round(rawDamage(power, attack, formulas));
}

function rollCritical(critChance, critical, roll) {
  const isCritical = roll() < (critChance ?? critical.chance);
  return { isCritical, multiplier: isCritical ? critical.multiplier : 1 };
}

export function calculateDamage(hit, rules, roll) {
  const { power, attack, attackType, defenderTypes, critChance, modifiers = [] } = hit;
  const base = rawDamage(power, attack, rules.formulas);
  const matchup = matchupOf(rules.typeChart, attackType, defenderTypes);
  const typed = base * rules.typeMultipliers[matchup];
  const critical = rollCritical(critChance, rules.critical, roll);
  const modified = applyModifiers(typed * critical.multiplier, modifiers);
  const amount = Math.max(rules.minimumDamage, Math.floor(modified + roll()));
  return { amount, matchup, critical: critical.isCritical };
}
