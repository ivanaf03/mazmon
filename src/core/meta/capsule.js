import { createRandom } from '../random/rng.js';
import { createRarityPicker } from '../recruit/recruit.js';
import { add, has } from '../run/collection.js';
import { canSpend, spendCoins } from './wallet.js';

const CAPSULE_CHANNEL = 'capsule';

export function createCapsuleState(seed) {
  return { seed, pulls: 0, obtained: [] };
}

export function canPull(collection, cost) {
  return canSpend(collection.wallet, cost);
}

function rollFor(capsule) {
  return createRandom(capsule.seed).channel(`${CAPSULE_CHANNEL}/${capsule.pulls}`);
}

export function pullCapsule(collection, { pool, recruit, cost }) {
  const { capsule } = collection;
  const pickPokemon = createRarityPicker(pool, recruit.rarityWeights);
  const pokemonId = pickPokemon(rollFor(capsule));
  const isNew = !has(collection, pokemonId);
  const obtained = isNew ? [...capsule.obtained, pokemonId] : capsule.obtained;
  const updated = {
    ...add(collection, pokemonId),
    wallet: spendCoins(collection.wallet, cost),
    capsule: { ...capsule, pulls: capsule.pulls + 1, obtained },
  };
  return { collection: updated, result: { pokemonId, isNew } };
}
