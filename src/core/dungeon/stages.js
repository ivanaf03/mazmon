import { averageRating } from './rating.js';

const ANY_LEVEL = 1;

export function isEvolved(pokemon) {
  return pokemon.evolvesFrom !== null;
}

function isFinalForm(pokemon) {
  return isEvolved(pokemon) && pokemon.evolutions.length === 0;
}

export function minimumLevelOf(pokemon, { evolvedLevel, finalFormLevel, weakRating }) {
  if (averageRating(pokemon) < weakRating) return ANY_LEVEL;
  if (isFinalForm(pokemon)) return finalFormLevel;
  return isEvolved(pokemon) ? evolvedLevel : ANY_LEVEL;
}
