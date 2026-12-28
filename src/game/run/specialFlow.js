import { ROOM_CLASSES } from '../../core/dungeon/layout.js';
import { rollOffers } from '../../core/run/offers.js';
import {
  FLOOR_USES,
  harvestBerry,
  isAllyDecided,
  isCleared,
  isTradeOpen,
  isUsed,
  markUsed,
  recordTrade,
  takeTreasure,
} from '../../core/run/runState.js';

export function createSpecialFlow({ session, planned, pokedex, balance, readRun, settle }) {
  const { plan } = session;
  const { cell, roomClass } = planned;
  const { treasure, trade, garden } = balance.specialRooms;
  const itemIds = pokedex.allHeldItems().map(({ id }) => id);
  const berryIds = pokedex.allBerries().map(({ id }) => id);
  const stoneTypes = pokedex.allStones().map(({ type }) => type);
  const tradedIds = { [FLOOR_USES.stoneTrade]: stoneTypes, [FLOOR_USES.itemTrade]: itemIds };

  function offersOf(kind, ids, count) {
    const { seed, floor } = readRun();
    return rollOffers({ seed, floor, cell, kind, ids }, count);
  }

  function gardenBerries() {
    if (roomClass !== ROOM_CLASSES.garden) return [];
    const { harvested } = readRun();
    return offersOf(FLOOR_USES.garden, berryIds, garden.trees).map((id) => ({
      id,
      isHarvested: harvested.includes(id),
    }));
  }

  function harvest(berryId) {
    const isLast = gardenBerries().every(({ id, isHarvested }) => isHarvested || id === berryId);
    const run = harvestBerry(readRun(), berryId);
    settle(isLast ? markUsed(run, FLOOR_USES.garden) : run);
  }

  return {
    gardenBerries,
    harvestBerry: harvest,
    treasureOffers() {
      const isTaken = isUsed(readRun(), FLOOR_USES.treasure);
      if (roomClass !== ROOM_CLASSES.treasure || isTaken) return [];
      return offersOf(FLOOR_USES.treasure, itemIds, treasure.offers);
    },
    takeTreasure: (itemId) => settle(takeTreasure(readRun(), itemId)),
    isAltarUsed: () => isUsed(readRun(), FLOOR_USES.altar),
    isTradeOpen: () => isTradeOpen(readRun()),
    isTradeUsed: (use) => isUsed(readRun(), use),
    tradeOffers: (use) => offersOf(use, tradedIds[use], trade.offers),
    trade: (change) => settle(recordTrade(readRun(), change)),
    isFloorSeen: () => isUsed(readRun(), FLOOR_USES.lookout),
    seeFloor: () => settle(markUsed(readRun(), FLOOR_USES.lookout)),
    bossTypes: () => plan.bosses.map((id) => pokedex.getPokemon(id).types),
    levelCap: () => plan.levels.boss,
    isChampionPrizePending: () =>
      roomClass === ROOM_CLASSES.champion &&
      isCleared(readRun(), cell) &&
      !isAllyDecided(readRun(), cell),
  };
}
