import { pullCapsule } from './capsule.js';
import { createWallet, earnCoins } from './wallet.js';

function replayPull(collection, pullIndex, { pool, recruit, cost }) {
  const replayed = {
    ...collection,
    wallet: earnCoins(createWallet(), cost),
    capsule: { ...collection.capsule, pulls: pullIndex },
  };
  return pullCapsule(replayed, { pool, recruit, cost }).result.pokemonId;
}

export function recentPulls(collection, { pool, recruit, cost, count }) {
  const total = collection.capsule.pulls;
  const first = Math.max(0, total - count);
  const indexes = Array.from({ length: total - first }, (_, offset) => total - 1 - offset);
  return indexes.map((pullIndex) => ({
    pullIndex,
    pokemonId: replayPull(collection, pullIndex, { pool, recruit, cost }),
  }));
}
