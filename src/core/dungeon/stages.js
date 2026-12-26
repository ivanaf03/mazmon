const ANY_LEVEL = 1;

function isEvolved(pokemon) {
  return pokemon.evolvesFrom !== null;
}

function isFinalForm(pokemon) {
  return isEvolved(pokemon) && pokemon.evolutions.length === 0;
}

export function minimumLevelOf(pokemon, { evolvedLevel, finalFormLevel }) {
  if (isFinalForm(pokemon)) return finalFormLevel;
  return isEvolved(pokemon) ? evolvedLevel : ANY_LEVEL;
}
