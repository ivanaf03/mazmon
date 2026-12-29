import { statsAt } from '../../core/combat/stats.js';
import { HELD_SLOTS, createHeldLookup } from '../../core/run/heldItems.js';
import { targetsWith } from '../../core/run/evolve.js';
import { itemKeyFor } from '../assets/items.js';
import { fillTemplate } from '../ui/format.js';
import { rarityColorOf } from '../ui/itemRarity.js';
import { describeEffects } from '../ui/itemText.js';
import { createEquipModel } from './equipModel.js';
import { createUseModel } from './useModel.js';

export const BAG_TABS = Object.freeze({ use: 'use', items: 'items', berries: 'berries' });

export const TAB_ORDER = Object.values(BAG_TABS);

function raritySections({ rewards }, { rarities }) {
  const bestFirst = Object.keys(rewards.itemRarities).reverse();
  return (pokedex) =>
    bestFirst.map((rarity) => ({
      title: rarities[rarity],
      color: rarityColorOf({ rarity }),
      items: pokedex.allHeldItems().filter((item) => item.rarity === rarity),
    }));
}

const berrySections = (pokedex) => [{ title: null, color: null, items: pokedex.allBerries() }];

export function createBagModel(context) {
  const { access, pokedex, balance, text } = context;
  const labels = text.bag;
  const { boostedPokemonOf } = createHeldLookup(pokedex, balance.formulas);
  const models = {
    [BAG_TABS.use]: createUseModel(context),
    [BAG_TABS.items]: createEquipModel(context, {
      slot: HELD_SLOTS.item,
      sectionsOf: raritySections(balance, text),
    }),
    [BAG_TABS.berries]: createEquipModel(context, {
      slot: HELD_SLOTS.berry,
      sectionsOf: berrySections,
    }),
  };

  const sectionsOf = (tab) => models[tab].sections().filter(({ items }) => items.length > 0);
  const itemsOf = (tab) => sectionsOf(tab).flatMap(({ items }) => items);
  const countIn = (tab) => itemsOf(tab).reduce((total, { count }) => total + count, 0);

  function heldEntry(member, slot) {
    const itemId = member[slot];
    if (itemId === null) return { slot, itemId };
    const item = pokedex.getItem(itemId);
    return {
      slot,
      itemId,
      textureKey: itemKeyFor(itemId),
      color: rarityColorOf(item),
      description: fillTemplate(access.canUseItems() ? labels.held : labels.item, {
        name: item.name,
        effect: describeEffects(item, { text, typeChart: pokedex.typeChart }),
      }),
    };
  }

  const heldEntries = (member) => Object.values(HELD_SLOTS).map((slot) => heldEntry(member, slot));

  function rowOf(tab, member, itemId) {
    const pokemon = pokedex.getPokemon(member.pokemonId);
    const canUse = access.canUseItems();
    const { blocked, ready } =
      itemId === null
        ? { blocked: models[tab].idleStatus(member) }
        : models[tab].useOf(member, pokemon, itemId);
    const isReady = blocked === null && canUse;
    return {
      member,
      pokemon,
      isReady,
      canRemove: canUse,
      icons: models[tab].iconsOf(member, pokemon),
      held: tab === BAG_TABS.use ? [] : heldEntries(member),
      status: blocked ?? (isReady ? ready : labels.blocks.combat),
    };
  }

  return {
    sections: sectionsOf,
    slotOf: (tab) => models[tab].slot,
    startingTab: () => TAB_ORDER.find((tab) => itemsOf(tab).length > 0) ?? BAG_TABS.use,
    tabLabels: () =>
      TAB_ORDER.map((tab) => fillTemplate(labels.tabs[tab], { count: countIn(tab) })),
    rows: (tab, itemId) => access.team().members.map((member) => rowOf(tab, member, itemId)),
    targetsOf: ({ pokemon }, stoneType) =>
      targetsWith(pokemon, stoneType).map((id) => pokedex.getPokemon(id)),
    statsOf(member, pokemon) {
      const evolved = boostedPokemonOf({ ...member, pokemonId: pokemon.id });
      return statsAt(evolved, member.level, balance.formulas);
    },
  };
}
