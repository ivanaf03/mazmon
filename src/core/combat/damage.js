import { applyModifiersAndRound } from './modifiers.js';

export function calculateDamage({ power, attack }, formulas, modifiers = []) {
  const { base, perAttack, ratingScale } = formulas.damage;
  const raw = power * (base + (perAttack * attack) / ratingScale);
  return applyModifiersAndRound(raw, modifiers);
}
