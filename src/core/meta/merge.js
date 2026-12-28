import { add } from '../run/collection.js';

export function compareProgress(one, other) {
  const differences = [
    one.wallet.earned - other.wallet.earned,
    one.stats.playTimeMs - other.stats.playTimeMs,
    one.wallet.spent - other.wallet.spent,
  ];
  return differences.find((difference) => difference !== 0) ?? 0;
}

export function mergeRecruits(collection, pokemonIds) {
  return pokemonIds.reduce(add, collection);
}

export function mergeCollections(local, incoming) {
  const best = compareProgress(local, incoming) >= 0 ? local : incoming;
  return { ...best, recruited: { ...incoming.recruited, ...local.recruited } };
}
