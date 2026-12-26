import { matchupOf } from './effectiveness.js';
import { applyModifiers } from './modifiers.js';
import { defenseFactor, rawDamage } from './stats.js';

export function contactDamage(power, { attacker, defender }, rules) {
  const { formulas, minimumDamage } = rules;
  const amount = rawDamage(power, attacker, formulas) * defenseFactor(defender.defense, formulas);
  return Math.max(minimumDamage, Math.round(amount));
}

export function mitigatedDamage(amount, defender, { formulas, minimumDamage }) {
  const mitigated = amount * defenseFactor(defender.defense, formulas);
  return Math.max(minimumDamage, Math.round(mitigated));
}

export function unmitigatedDamage(amount, defender, { formulas }) {
  return amount / defenseFactor(defender.defense, formulas);
}

function rollCritical(critChance, critical, roll) {
  const isCritical = roll() < (critChance ?? critical.chance);
  return { isCritical, multiplier: isCritical ? critical.multiplier : 1 };
}

export function calculateDamage(hit, rules, roll) {
  const { power, attacker, defender, attackType, critChance, modifiers = [] } = hit;
  const { formulas } = rules;
  const base = rawDamage(power, attacker, formulas) * defenseFactor(defender.defense, formulas);
  const matchup = matchupOf(rules.typeChart, attackType, defender.types);
  const typed = base * rules.typeMultipliers[matchup];
  const critical = rollCritical(critChance, rules.critical, roll);
  const modified = applyModifiers(typed * critical.multiplier, modifiers);
  const amount = Math.max(rules.minimumDamage, Math.floor(modified + roll()));
  return { amount, matchup, critical: critical.isCritical };
}
