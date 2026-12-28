import { recordFinishedRun } from '../../core/run/collection.js';
import { SAVE_KINDS } from '../../core/run/saveFormat.js';
import { canStartRun } from '../../core/run/starters.js';
import { summarizeRun } from '../../core/stats/playerStats.js';

const COLLECTION_KEY = 'collection';

export function recordRunEnd(registry, run, result) {
  const pokedex = registry.get('pokedex');
  const [starterId] = run.roster;
  const summary = summarizeRun(run, result, {
    typesOf: (pokemonId) => pokedex.getPokemon(pokemonId).types,
    isRanked: canStartRun(pokedex.getPokemon(starterId)),
    endedAt: Date.now(),
  });
  const collection = recordFinishedRun(registry.get(COLLECTION_KEY), summary);
  registry.set(COLLECTION_KEY, collection);
  registry.get('saves').save(SAVE_KINDS.collection, collection);
}
