import { createCombatant } from './combatant.js';
import { createHealth } from './health.js';

function boostedRating(rating, multiplier, { base, slope, ratingScale }) {
  const factor = (base + (slope * rating) / ratingScale) * multiplier;
  return ((factor - base) * ratingScale) / slope;
}

export function createGuardianCombatant(options, multipliers, formulas) {
  const combatant = createCombatant(options, formulas);
  const { damage, defense } = formulas;
  return {
    ...combatant,
    growth: combatant.growth * multipliers.attack,
    attack: boostedRating(combatant.attack, multipliers.attack, {
      ...damage,
      slope: damage.perAttack,
    }),
    defense: boostedRating(combatant.defense, multipliers.defense, {
      ...defense,
      slope: defense.perDefense,
    }),
    speed: Math.round(combatant.speed * multipliers.speed),
    health: createHealth(
      Math.round(combatant.health.max * multipliers.health),
      combatant.health.minimum,
    ),
  };
}
