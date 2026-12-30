function linear({ base, perPoint }, rating) {
  return base + perPoint * rating;
}

export function boostedRating(rating, bonus, { base, perPoint }) {
  return rating + bonus * (base / perPoint + rating);
}

export function levelGrowth(level, { growthPerLevel }) {
  return 1 + growthPerLevel * (level - 1);
}

export function maxHealthAt(rating, level, formulas) {
  return Math.round(linear(formulas.health, rating) * levelGrowth(level, formulas));
}

export function speedAt(rating, level, formulas) {
  return Math.round(linear(formulas.speed, rating) + formulas.speed.perLevel * (level - 1));
}

export function rawDamage(power, { attack, level }, formulas) {
  const { base, perAttack, ratingScale } = formulas.damage;
  const attackFactor = base + (perAttack * attack) / ratingScale;
  return power * attackFactor * levelGrowth(level, formulas);
}

export function defenseFactor(rating, formulas) {
  const { base, perDefense, ratingScale } = formulas.defense;
  return 1 / (base + (perDefense * rating) / ratingScale);
}

export function statsAt(pokemon, level, formulas) {
  const { attack, health, defense, speed } = pokemon.stats;
  return {
    attack: Math.round(rawDamage(formulas.referencePower, { attack, level }, formulas)),
    health: maxHealthAt(health, level, formulas),
    defense: Math.round(defense),
    speed: speedAt(speed, level, formulas),
  };
}
