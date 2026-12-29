import { add } from '../../core/run/collection.js';
import { SAVE_KINDS } from '../../core/run/saveFormat.js';

const COLLECTION_KEY = 'collection';

export function addToCollection(registry, saves, pokemonId) {
  const collection = add(registry.get(COLLECTION_KEY), pokemonId);
  registry.set(COLLECTION_KEY, collection);
  saves.save(SAVE_KINDS.collection, collection);
}
