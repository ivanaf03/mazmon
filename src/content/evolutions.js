function targetProblem(pokemon, { id, types }, pokemonById) {
  if (!pokemonById.has(id)) return `No Pokémon with id ${id}`;
  const foreign = types.find((type) => !pokemon.types.includes(type));
  return foreign ? `${pokemon.name} does not have type ${foreign}` : null;
}

function reachesItself(origin, pokemonById) {
  const visited = new Set();
  const pending = origin.evolutions.map(({ id }) => id);
  while (pending.length > 0) {
    const id = pending.pop();
    if (id === origin.id) return true;
    if (visited.has(id)) continue;
    visited.add(id);
    pending.push(...(pokemonById.get(id)?.evolutions ?? []).map((target) => target.id));
  }
  return false;
}

function parentsOf(pokemonById, reportProblem) {
  const parents = new Map();
  for (const pokemon of pokemonById.values()) {
    for (const { id } of pokemon.evolutions) {
      if (parents.has(id)) reportProblem(pokemon, `Pokémon ${id} already evolves from another`);
      else parents.set(id, pokemon.id);
    }
  }
  return parents;
}

export function attachEvolutions(pokemonById, reportProblem) {
  for (const pokemon of pokemonById.values()) {
    pokemon.evolutions
      .map((target) => targetProblem(pokemon, target, pokemonById))
      .filter(Boolean)
      .forEach((problem) => reportProblem(pokemon, problem));
    if (reachesItself(pokemon, pokemonById)) reportProblem(pokemon, 'Evolution loop');
  }
  const parents = parentsOf(pokemonById, reportProblem);
  for (const pokemon of pokemonById.values()) {
    pokemon.evolvesFrom = parents.get(pokemon.id) ?? null;
  }
}
