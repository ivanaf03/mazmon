import { ALL_GROUPS } from '../../core/wiki/itemQuery.js';
import { itemKeyFor } from '../assets/items.js';
import { rarityColorOf } from '../ui/itemRarity.js';

const OTHER = 'other';
const BERRIES = 'berries';

function entryOf(item) {
  return { ...item, textureKey: itemKeyFor(item.id), color: rarityColorOf(item) };
}

export function itemSections({ pokedex, text, itemRarities }) {
  const { groups } = text.wiki.items;
  const held = Object.keys(itemRarities)
    .reverse()
    .map((rarity) => ({
      key: rarity,
      title: text.rarities[rarity],
      color: rarityColorOf({ rarity }),
      items: pokedex.allHeldItems().filter((item) => item.rarity === rarity),
    }));
  const usable = pokedex.allItems().filter(({ effects }) => effects === undefined);
  const sections = [
    ...held,
    { key: OTHER, title: groups.other, color: null, items: usable },
    { key: BERRIES, title: groups.berries, color: null, items: pokedex.allBerries() },
  ];
  return sections.map((section) => ({ ...section, items: section.items.map(entryOf) }));
}

export function groupOptions(sections, text) {
  return [
    { value: ALL_GROUPS, label: text.wiki.items.groups.all },
    ...sections.map(({ key, title, color }) => ({ value: key, label: title, fill: color })),
  ];
}
