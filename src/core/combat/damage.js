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

function rollCritical({ critChance, critMultiplier }, critical, roll) {
  const isCritical = roll() < (critChance ?? critical.chance);
  return { isCritical, multiplier: isCritical ? (critMultiplier ?? critical.multiplier) : 1 };
}

export function calculateDamage(hit, rules, roll) {
  const { power, attacker, defender, matchup, modifiers = [] } = hit;
  const { formulas } = rules;
  const base = rawDamage(power, attacker, formulas) * defenseFactor(defender.defense, formulas);
  const typed = base * rules.typeMultipliers[matchup];
  const critical = rollCritical(hit, rules.critical, roll);
  const modified = applyModifiers(typed * critical.multiplier, modifiers);
  const amount = Math.max(rules.minimumDamage, Math.floor(modified + roll()));
  return { amount, matchup, critical: critical.isCritical };
}
