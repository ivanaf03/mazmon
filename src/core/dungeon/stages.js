import { averageRating } from './rating.js';

const ANY_LEVEL = 1;

export function isEvolved(pokemon) {
  return pokemon.evolvesFrom !== null;
}

export function originOf(pokemon, getPokemon) {
  let origin = pokemon;
  while (origin.evolvesFrom !== null) origin = getPokemon(origin.evolvesFrom);
  return origin;
}

function isFinalForm(pokemon) {
  return isEvolved(pokemon) && pokemon.evolutions.length === 0;
}

export function minimumLevelOf(pokemon, { evolvedLevel, finalFormLevel, weakRating }) {
  if (averageRating(pokemon) < weakRating) return ANY_LEVEL;
  if (isFinalForm(pokemon)) return finalFormLevel;
  return isEvolved(pokemon) ? evolvedLevel : ANY_LEVEL;
}
