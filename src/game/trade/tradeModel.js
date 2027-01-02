import { countOf } from '../../core/run/bag.js';
import { FLOOR_USES } from '../../core/run/runState.js';
import { itemKeyFor } from '../assets/items.js';
import { stoneKeyFor } from '../assets/stones.js';
import { fillTemplate } from '../ui/format.js';
import { rarityColorOf } from '../ui/itemRarity.js';
import { describeEffects } from '../ui/itemText.js';

export const TRADE_TABS = Object.freeze({ stones: 'stones', items: 'items' });
export const TRADE_ORDER = Object.values(TRADE_TABS);

export function toggleGiven(given, { id, count }, needed) {
  const used = given.filter((givenId) => givenId === id).length;
  const isFull = given.length === needed;
  if (used === count || (isFull && used > 0)) return given.toSpliced(given.lastIndexOf(id), 1);
  return [...(isFull ? given.slice(0, -1) : given), id];
}

export function createTradeModel({ access, pokedex, balance, text }) {
  const { stonesGiven, itemsGiven } = balance.specialRooms.trade;

  function stoneEntry(type) {
    const { name } = pokedex.stoneForType(type);
    const effect = fillTemplate(text.bag.stoneEffect, { type: pokedex.typeChart[type].name });
    return {
      id: type,
      name,
      summary: effect,
      textureKey: stoneKeyFor(type),
      description: fillTemplate(text.bag.item, { name, effect }),
    };
  }

  function itemEntry(id) {
    const item = pokedex.getItem(id);
    const effect = describeEffects(item, { text, typeChart: pokedex.typeChart });
    return {
      id,
      name: item.name,
      summary: text.rarities[item.rarity],
      color: rarityColorOf(item),
      textureKey: itemKeyFor(id),
      description: fillTemplate(text.bag.item, { name: item.name, effect }),
    };
  }

  const kinds = {
    [TRADE_TABS.stones]: {
      use: FLOOR_USES.stoneTrade,
      needed: stonesGiven,
      ids: pokedex.allStones().map(({ type }) => type),
      entryOf: stoneEntry,
    },
    [TRADE_TABS.items]: {
      use: FLOOR_USES.itemTrade,
      needed: itemsGiven,
      ids: pokedex.allHeldItems().map(({ id }) => id),
      entryOf: itemEntry,
    },
  };

  function ownedEntries(tab) {
    const { ids, entryOf } = kinds[tab];
    const bag = access.bag();
    return ids
      .filter((id) => countOf(bag, id) > 0)
      .map((id) => ({
        ...entryOf(id),
        count: countOf(bag, id),
        caption: fillTemplate(text.bag.amount, { count: countOf(bag, id) }),
      }));
  }

  return {
    needed: (tab) => kinds[tab].needed,
    isUsed: (tab) => access.isUsed(kinds[tab].use),
    owned: ownedEntries,
    canPay: (tab) =>
      ownedEntries(tab).reduce((total, { count }) => total + count, 0) >= kinds[tab].needed,
    offers: (tab) => access.offers(kinds[tab].use).map(kinds[tab].entryOf),
    trade: (tab, { given, received }) => access.trade({ use: kinds[tab].use, given, received }),
    startingTab() {
      const isReady = (tab) => !this.isUsed(tab) && this.canPay(tab);
      return TRADE_ORDER.find(isReady) ?? TRADE_TABS.stones;
    },
  };
}
