import { countOf } from '../../core/run/bag.js';
import { HELD_SLOTS, heldIdsOf } from '../../core/run/heldItems.js';
import { hasEffect } from '../../core/combat/held/heldEffects.js';
import { itemKeyFor } from '../assets/items.js';
import { fillTemplate } from '../ui/format.js';
import { rarityColorOf } from '../ui/itemRarity.js';
import { describeEffects } from '../ui/itemText.js';

const SLOTS = Object.values(HELD_SLOTS);

export function createEquipModel({ access, pokedex, text }) {
  const labels = text.bag;
  const nameOf = (itemId) => pokedex.getItem(itemId).name;

  function changeOf(id) {
    if (SLOTS.includes(id)) return { slot: id, itemId: null };
    return { slot: pokedex.isBerry(id) ? HELD_SLOTS.berry : HELD_SLOTS.item, itemId: id };
  }

  function uselessReason({ effects }, pokemon) {
    const boost = effects.find(({ id }) => id === 'typePower');
    if (boost && !pokemon.types.includes(boost.type))
      return fillTemplate(labels.uselessType, { type: pokedex.typeChart[boost.type].name });
    if (hasEffect(effects, 'float') && pokemon.types.includes('flying')) return labels.uselessFloat;
    const needsEvolution = hasEffect(effects, 'evolvingResist');
    return needsEvolution && pokemon.evolutions.length === 0 ? labels.uselessEvolution : null;
  }

  function unequipUse(heldId, slot) {
    if (heldId === null) return { blocked: labels.blocks.nothingHeld[slot] };
    return { blocked: null, ready: fillTemplate(labels.canUnequip, { name: nameOf(heldId) }) };
  }

  function equipUse(heldId, pokemon, itemId) {
    if (heldId === itemId) return { blocked: labels.blocks.sameItem };
    const warning = uselessReason(pokedex.getItem(itemId), pokemon);
    if (warning) return { blocked: null, ready: warning };
    if (heldId === null) return { blocked: null, ready: labels.canEquip };
    return { blocked: null, ready: fillTemplate(labels.canSwap, { name: nameOf(heldId) }) };
  }

  function equipItem(item) {
    return {
      id: item.id,
      color: rarityColorOf(item),
      textureKey: itemKeyFor(item.id),
      caption: fillTemplate(labels.amount, { count: countOf(access.bag(), item.id) }),
      description: fillTemplate(labels.item, {
        name: item.name,
        effect: describeEffects(item, { text, typeChart: pokedex.typeChart }),
      }),
      isRemoval: false,
    };
  }

  function unequipItems() {
    const { members } = access.team();
    return SLOTS.filter((slot) => members.some((member) => member[slot] !== null)).map((slot) => ({
      id: slot,
      textureKey: null,
      caption: labels.unequip[slot],
      description: labels.unequipHelp[slot],
      isRemoval: true,
    }));
  }

  return {
    changeOf,
    items: () => [
      ...unequipItems(),
      ...[...pokedex.allHeldItems(), ...pokedex.allBerries()]
        .filter(({ id }) => countOf(access.bag(), id) > 0)
        .map(equipItem),
    ],
    useOf(member, pokemon, id) {
      const { slot, itemId } = changeOf(id);
      const heldId = member[slot];
      return itemId === null ? unequipUse(heldId, slot) : equipUse(heldId, pokemon, itemId);
    },
    iconsOf: (member) => heldIdsOf(member).map(itemKeyFor),
  };
}
