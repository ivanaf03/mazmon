import { statsAt } from '../../core/combat/stats.js';
import { createHeldLookup } from '../../core/run/heldItems.js';
import { targetsWith } from '../../core/run/evolve.js';
import { fillTemplate } from '../ui/format.js';
import { createEquipModel } from './equipModel.js';
import { createUseModel } from './useModel.js';

export const BAG_TABS = Object.freeze({ use: 'use', equip: 'equip' });

export const TAB_ORDER = Object.values(BAG_TABS);

export function createBagModel(context) {
  const { access, pokedex, balance, text } = context;
  const labels = text.bag;
  const { boostedPokemonOf } = createHeldLookup(pokedex, balance.formulas);
  const models = {
    [BAG_TABS.use]: createUseModel(context),
    [BAG_TABS.equip]: createEquipModel(context),
  };

  function idleRow(member) {
    const pokemon = pokedex.getPokemon(member.pokemonId);
    return { member, pokemon, isReady: false, icons: [], status: '' };
  }

  function memberRow(tab, member, itemId) {
    const pokemon = pokedex.getPokemon(member.pokemonId);
    const { blocked, ready } = models[tab].useOf(member, pokemon, itemId);
    const isReady = blocked === null && access.canUseItems();
    return {
      member,
      pokemon,
      isReady,
      icons: models[tab].iconsOf(member, pokemon),
      status: blocked ?? (isReady ? ready : labels.blocks.combat),
    };
  }

  return {
    items: (tab) => models[tab].items(),
    startingTab: () => TAB_ORDER.find((tab) => models[tab].items().length > 0) ?? BAG_TABS.use,
    tabLabels: () =>
      TAB_ORDER.map((tab) =>
        fillTemplate(labels.tabs[tab], {
          count: models[tab].items().filter(({ isRemoval }) => !isRemoval).length,
        }),
      ),
    idleRows: () => access.team().members.map(idleRow),
    rows: (tab, itemId) => access.team().members.map((member) => memberRow(tab, member, itemId)),
    targetsOf: ({ pokemon }, stoneType) =>
      targetsWith(pokemon, stoneType).map((id) => pokedex.getPokemon(id)),
    statsOf(member, pokemon) {
      const evolved = boostedPokemonOf({ ...member, pokemonId: pokemon.id });
      return statsAt(evolved, member.level, balance.formulas);
    },
    equipChange: models[BAG_TABS.equip].changeOf,
  };
}
