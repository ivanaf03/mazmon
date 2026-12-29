import { canPull, pullCapsule } from '../../core/meta/capsule.js';
import { availableCoins } from '../../core/meta/wallet.js';
import { SAVE_KINDS } from '../../core/run/saveFormat.js';
import { leaderUnlockedBy } from '../../core/run/starters.js';
import { RARITY_COLORS } from '../ui/theme.js';

const COLLECTION_KEY = 'collection';

export function createCoinPurse(registry) {
  const { coins, recruit, capsule } = registry.get('balance');
  const pokedex = registry.get('pokedex');
  const cost = coins.capsuleCost;
  const collection = () => registry.get(COLLECTION_KEY);

  return {
    collection,
    canAfford: () => canPull(collection(), cost),
    coinsLeft: (isCoinInside) => availableCoins(collection().wallet) - (isCoinInside ? cost : 0),
    pull() {
      const { collection: updated, result } = pullCapsule(collection(), {
        pool: pokedex.poolPokemon(),
        recruit,
        cost,
      });
      const pokemon = pokedex.getPokemon(result.pokemonId);
      const unlockedLeader = leaderUnlockedBy(pokemon, collection(), pokedex.getPokemon);
      registry.set(COLLECTION_KEY, updated);
      registry.get('saves').save(SAVE_KINDS.collection, updated);
      return {
        pokemon,
        isNew: result.isNew,
        unlockedLeader,
        color: RARITY_COLORS[pokemon.rarity],
        rule: capsule.rarityEffects[pokemon.rarity],
        rarityShown: false,
        melodyPlayed: false,
      };
    },
  };
}
