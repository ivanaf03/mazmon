import { add as addToCollection } from '../../core/run/collection.js';
import { evolveMember } from '../../core/run/evolve.js';
import { SAVE_KINDS } from '../../core/run/saveFormat.js';
import { maxHealthAt } from '../../core/combat/stats.js';

export const BAG_SCENE = 'Bag';
const COLLECTION_KEY = 'collection';

function unlock(registry, saves, pokemonId) {
  const collection = addToCollection(registry.get(COLLECTION_KEY), pokemonId);
  registry.set(COLLECTION_KEY, collection);
  saves.save(SAVE_KINDS.collection, collection);
}

export function createBagAccess(scene, { flow, squad, pokedex, balance, saves }) {
  function evolve({ index, stoneType, targetId }) {
    const { pokemonId, level } = squad.team().members[index];
    const { stats } = pokedex.getPokemon(targetId);
    const maxHealth = maxHealthAt(stats.health, level, balance.formulas);
    unlock(scene.registry, saves, targetId);
    squad.apply((team) => evolveMember(team, index, { targetId, maxHealth }));
    flow.recordEvolution({ fromId: pokemonId, toId: targetId, stoneType });
  }

  return {
    team: () => squad.team(),
    bag: () => flow.bag(),
    canEvolveNow: () => flow.isCleared(),
    evolve,
  };
}

export function openBag(scene, access) {
  scene.scene.pause();
  scene.scene.launch(BAG_SCENE, { access, onClose: () => scene.scene.resume() });
}
