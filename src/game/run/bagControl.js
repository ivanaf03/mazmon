import { evolveMember } from '../../core/run/evolve.js';
import { createHeldLookup, holdItem } from '../../core/run/heldItems.js';
import { revive as reviveMember } from '../../core/run/team.js';
import { addToCollection } from './collectionStore.js';

export const BAG_SCENE = 'Bag';

export function createBagAccess(scene, { flow, squad, pokedex, balance, saves }) {
  const { maxHealthOf } = createHeldLookup(pokedex, balance.formulas);

  function evolve({ index, stoneType, targetId }) {
    const member = squad.team().members[index];
    const maxHealth = maxHealthOf({ ...member, pokemonId: targetId });
    addToCollection(scene.registry, saves, targetId);
    squad.apply((team) => evolveMember(team, index, { targetId, maxHealth }));
    flow.recordEvolution({ fromId: member.pokemonId, toId: targetId, stoneType });
  }

  function revive(index) {
    squad.apply((team) => reviveMember(team, index, balance.revives.healthRatio));
    flow.recordRevive();
  }

  function equip({ index, slot, itemId }) {
    const returned = squad.team().members[index][slot];
    squad.apply((team) => holdItem(team, index, { slot, itemId, maxHealthOf }));
    flow.recordEquip({ equipped: itemId, returned });
  }

  return {
    team: () => squad.team(),
    bag: () => flow.bag(),
    canUseItems: () => flow.isCalm(),
    evolve,
    revive,
    equip,
  };
}

export function openBag(scene, access) {
  scene.scene.pause();
  scene.scene.launch(BAG_SCENE, { access, onClose: () => scene.scene.resume() });
}
