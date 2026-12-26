import { countOf } from '../../core/run/bag.js';
import { hasEffect } from '../../core/combat/held/heldEffects.js';
import { itemKeyFor } from '../assets/items.js';
import { fillTemplate } from '../ui/format.js';
import { describeEffects } from '../ui/itemText.js';

export const UNEQUIP_ID = null;

export function createEquipModel({ access, pokedex, text }) {
  const labels = text.bag;
  const nameOf = (itemId) => pokedex.getItem(itemId).name;

  function uselessReason({ effects }, pokemon) {
    const boost = effects.find(({ id }) => id === 'typePower');
    if (boost && !pokemon.types.includes(boost.type))
      return fillTemplate(labels.uselessType, { type: pokedex.typeChart[boost.type].name });
    const needsEvolution = hasEffect(effects, 'evolvingResist');
    return needsEvolution && pokemon.evolutions.length === 0 ? labels.uselessEvolution : null;
  }

  function unequipUse({ heldItem }) {
    if (heldItem === null) return { blocked: labels.blocks.nothingHeld };
    return { blocked: null, ready: fillTemplate(labels.canUnequip, { name: nameOf(heldItem) }) };
  }

  function equipUse({ heldItem }, pokemon, itemId) {
    if (heldItem === itemId) return { blocked: labels.blocks.sameItem };
    const warning = uselessReason(pokedex.getItem(itemId), pokemon);
    if (warning) return { blocked: null, ready: warning };
    if (heldItem === null) return { blocked: null, ready: labels.canEquip };
    return { blocked: null, ready: fillTemplate(labels.canSwap, { name: nameOf(heldItem) }) };
  }

  function equipItem(item) {
    return {
      id: item.id,
      textureKey: itemKeyFor(item.id),
      caption: fillTemplate(labels.amount, { count: countOf(access.bag(), item.id) }),
      description: fillTemplate(labels.item, {
        name: item.name,
        effect: describeEffects(item, { text, typeChart: pokedex.typeChart }),
      }),
    };
  }

  function unequipItems() {
    const isAnyHeld = access.team().members.some(({ heldItem }) => heldItem !== null);
    if (!isAnyHeld) return [];
    return [
      {
        id: UNEQUIP_ID,
        textureKey: null,
        caption: labels.unequip,
        description: labels.unequipHelp,
      },
    ];
  }

  return {
    items: () => [
      ...unequipItems(),
      ...pokedex
        .allHeldItems()
        .filter(({ id }) => countOf(access.bag(), id) > 0)
        .map(equipItem),
    ],
    useOf: (member, pokemon, itemId) =>
      itemId === UNEQUIP_ID ? unequipUse(member) : equipUse(member, pokemon, itemId),
    iconsOf: ({ heldItem }) => (heldItem === null ? [] : [itemKeyFor(heldItem)]),
  };
}
