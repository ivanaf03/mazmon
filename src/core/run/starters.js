import { isEvolved, originOf } from '../dungeon/stages.js';
import { recruitedIds } from './collection.js';

export function canStartRun(pokemon) {
  return !isEvolved(pokemon);
}

export function leaderSources(collection, getPokemon) {
  const sources = new Map();
  for (const recruited of recruitedIds(collection).map(getPokemon)) {
    const leader = originOf(recruited, getPokemon);
    if (recruited === leader || !sources.has(leader)) sources.set(leader, recruited);
  }
  return sources;
}

export function leaderUnlockedBy(pokemon, collection, getPokemon) {
  if (canStartRun(pokemon)) return null;
  const leader = originOf(pokemon, getPokemon);
  return leaderSources(collection, getPokemon).has(leader) ? null : leader;
}
