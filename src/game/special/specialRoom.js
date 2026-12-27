import { ROOM_CLASSES } from '../../core/dungeon/layout.js';
import { createAltarStop } from './altarStop.js';
import { createDojoStop } from './dojoStop.js';
import { createElderStop } from './elderStop.js';
import { createGardenTrees } from './gardenTrees.js';
import { createHordeLoot } from './hordeLoot.js';
import { createLookoutStop } from './lookoutStop.js';
import { createTradeStop } from './tradeStop.js';
import { createTreasureStands } from './treasureStands.js';

const BUILDERS = {
  [ROOM_CLASSES.treasure]: createTreasureStands,
  [ROOM_CLASSES.trade]: createTradeStop,
  [ROOM_CLASSES.altar]: createAltarStop,
  [ROOM_CLASSES.horde]: createHordeLoot,
  [ROOM_CLASSES.dojo]: createDojoStop,
  [ROOM_CLASSES.lookout]: createLookoutStop,
  [ROOM_CLASSES.elder]: createElderStop,
  [ROOM_CLASSES.garden]: createGardenTrees,
};

export function createSpecialRoom(scene, context) {
  return BUILDERS[context.visit.planned.roomClass]?.(scene, context) ?? null;
}
