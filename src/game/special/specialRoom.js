import { ROOM_CLASSES } from '../../core/dungeon/layout.js';
import { createAltarStop } from './altarStop.js';
import { createChampionStop } from './championStop.js';
import { createDojoStop } from './dojoStop.js';
import { createGardenTrees } from './gardenTrees.js';
import { createHordeLoot } from './hordeLoot.js';
import { createLookoutStop } from './lookoutStop.js';
import { createNestStop } from './nestStop.js';
import { createTradeStop } from './tradeStop.js';
import { createTreasureStands } from './treasureStands.js';

const BUILDERS = {
  [ROOM_CLASSES.treasure]: createTreasureStands,
  [ROOM_CLASSES.trade]: createTradeStop,
  [ROOM_CLASSES.altar]: createAltarStop,
  [ROOM_CLASSES.horde]: createHordeLoot,
  [ROOM_CLASSES.dojo]: createDojoStop,
  [ROOM_CLASSES.lookout]: createLookoutStop,
  [ROOM_CLASSES.garden]: createGardenTrees,
  [ROOM_CLASSES.champion]: createChampionStop,
  [ROOM_CLASSES.nest]: createNestStop,
};

export function createSpecialRoom(scene, context) {
  return BUILDERS[context.visit.planned.roomClass]?.(scene, context) ?? null;
}
