const MINIMUM_RATING = 1;
const FULL_RATING = 100;
const HIGHER_ATTACK_SHARE = 0.7;

export const ratingLimits = {
  attack: { zero: 20, full: 150 },
  health: { zero: 20, full: 130 },
  defense: { zero: 25, full: 130 },
  speed: { zero: 5, full: 150 },
};

function toRating(value, { zero, full }) {
  const rating = Math.round(((value - zero) / (full - zero)) * FULL_RATING);
  return Math.min(FULL_RATING, Math.max(MINIMUM_RATING, rating));
}

export function ratingsOf(base, limits) {
  const [hp, attack, defense, specialAttack, specialDefense, speed] = base;
  const higher = Math.max(attack, specialAttack);
  const lower = Math.min(attack, specialAttack);
  return [
    toRating(HIGHER_ATTACK_SHARE * higher + (1 - HIGHER_ATTACK_SHARE) * lower, limits.attack),
    toRating(hp, limits.health),
    toRating((defense + specialDefense) / 2, limits.defense),
    toRating(speed, limits.speed),
  ];
}
