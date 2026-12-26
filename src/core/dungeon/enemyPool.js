import { isWithinStrength } from './rating.js';
import { minimumLevelOf } from './stages.js';

const EXCLUDED_RARITY = 'legendary';
const MISSING_SPRITES = 'missing';

function isEnemyCandidate(pokemon, { level, strength, stages }) {
  if (pokemon.rarity === EXCLUDED_RARITY || pokemon.spriteStatus === MISSING_SPRITES) return false;
  return level >= minimumLevelOf(pokemon, stages) && isWithinStrength(pokemon, strength);
}

export function sharesTypes(pokemon, types) {
  return pokemon.types.some((type) => types.includes(type));
}

export function nativeCandidates(pool, { types, ...limits }) {
  return pool.filter(
    (pokemon) => sharesTypes(pokemon, types) && isEnemyCandidate(pokemon, limits),
  );
}
