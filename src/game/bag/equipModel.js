import { countOf } from '../../core/run/bag.js';
import { hasEffect } from '../../core/combat/held/heldEffects.js';
import { itemKeyFor } from '../assets/items.js';
import { fillTemplate } from '../ui/format.js';
import { rarityColorOf } from '../ui/itemRarity.js';
import { describeEffects } from '../ui/itemText.js';

const EVOLVING_EFFECTS = Object.freeze(['evolvingResist', 'evolvingPower']);

export function createEquipModel({ access, pokedex, text }, { slot, sectionsOf }) {
  const labels = text.bag;
  const nameOf = (itemId) => pokedex.getItem(itemId).name;

  function uselessReason({ effects }, pokemon) {
    const boost = effects.find(({ id }) => id === 'typePower');
    if (boost && !pokemon.types.includes(boost.type))
      return fillTemplate(labels.uselessType, { type: pokedex.typeChart[boost.type].name });
    if (hasEffect(effects, 'float') && pokemon.types.includes('flying')) return labels.uselessFloat;
    const needsEvolution = EVOLVING_EFFECTS.some((id) => hasEffect(effects, id));
    return needsEvolution && pokemon.evolutions.length === 0 ? labels.uselessEvolution : null;
  }

  function entryOf(item) {
    return {
      id: item.id,
      color: rarityColorOf(item),
      textureKey: itemKeyFor(item.id),
      count: countOf(access.bag(), item.id),
      description: fillTemplate(labels.item, {
        name: item.name,
        effect: describeEffects(item, { text, typeChart: pokedex.typeChart }),
      }),
    };
  }

  function idleStatus(member) {
    const heldId = member[slot];
    if (heldId === null) return labels.holdingNothing[slot];
    return fillTemplate(labels.holding, { name: nameOf(heldId) });
  }

  return {
    slot,
    idleStatus,
    sections: () =>
      sectionsOf(pokedex).map(({ items, ...section }) => ({
        ...section,
        items: items.map(entryOf).filter(({ count }) => count > 0),
      })),
    useOf(member, pokemon, itemId) {
      const heldId = member[slot];
      if (heldId === itemId) return { blocked: labels.blocks.sameItem };
      const warning = uselessReason(pokedex.getItem(itemId), pokemon);
      if (warning) return { blocked: null, ready: warning };
      if (heldId === null) return { blocked: null, ready: labels.canEquip };
      return { blocked: null, ready: fillTemplate(labels.canSwap, { name: nameOf(heldId) }) };
    },
    iconsOf: () => [],
  };
}
