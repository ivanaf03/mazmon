import { ROOM_CLASSES } from '../dungeon/layout.js';
import { REWARD_KINDS } from '../dungeon/rewards.js';
import { EMPTY_BAG, addItem, removeItem } from './bag.js';
import { REVIVE_ID } from './revives.js';

export const FLOOR_USES = Object.freeze({
  treasure: 'treasure',
  altar: 'altar',
  horde: 'horde',
  secret: 'secret',
  stoneTrade: 'stoneTrade',
  itemTrade: 'itemTrade',
  dojo: 'dojo',
  lookout: 'lookout',
  garden: 'garden',
  champion: 'champion',
  nest: 'nest',
});

const OPTIONAL_FIGHTS = Object.freeze({
  [ROOM_CLASSES.horde]: FLOOR_USES.horde,
  [ROOM_CLASSES.dojo]: FLOOR_USES.dojo,
  [ROOM_CLASSES.champion]: FLOOR_USES.champion,
  [ROOM_CLASSES.nest]: FLOOR_USES.nest,
});

function withUnique(list, value) {
  return list.includes(value) ? list : [...list, value];
}

function freshFloor(startCell) {
  return {
    currentRoom: startCell,
    visited: [startCell],
    cleared: [],
    broken: {},
    alliesDecided: [],
    coinCells: [],
    drops: {},
    restUsed: false,
    used: [],
    harvested: [],
  };
}

function highestLevelOf(team) {
  return Math.max(...team.members.map((member) => member.level));
}

export function createRun({ seed, startCell, team }) {
  return {
    seed,
    floor: 1,
    ...freshFloor(startCell),
    team,
    roster: team.members.map((member) => member.pokemonId),
    rolls: {},
    bag: EMPTY_BAG,
    evolved: [],
    stats: {
      defeated: 0,
      recruited: 0,
      bosses: 0,
      champions: 0,
      damageDealt: 0,
      damageTaken: 0,
      highestLevel: highestLevelOf(team),
      evolutions: 0,
      stones: 0,
    },
    elapsedMs: 0,
  };
}

export function recordProgress(run, { team, rolls, elapsedMs }) {
  const highestLevel = Math.max(run.stats.highestLevel, highestLevelOf(team));
  return { ...run, team, rolls, elapsedMs, stats: { ...run.stats, highestLevel } };
}

function addToStats(run, changes) {
  const stats = Object.fromEntries(
    Object.entries(changes).map(([key, amount]) => [key, run.stats[key] + amount]),
  );
  return { ...run, stats: { ...run.stats, ...stats } };
}

export function countDefeat(run) {
  return addToStats(run, { defeated: 1 });
}

export function countRecruit(run, pokemonId) {
  return { ...addToStats(run, { recruited: 1 }), roster: withUnique(run.roster, pokemonId) };
}

export function countBoss(run) {
  return addToStats(run, { bosses: 1 });
}

export function countChampion(run) {
  return addToStats(run, { champions: 1 });
}

export function countDamage(run, { dealt = 0, taken = 0 }) {
  return addToStats(run, { damageDealt: dealt, damageTaken: taken });
}

export function enterRoom(run, cell) {
  return { ...run, currentRoom: cell, visited: withUnique(run.visited, cell) };
}

export function clearRoom(run, cell) {
  return { ...run, cleared: withUnique(run.cleared, cell) };
}

export function isCleared(run, cell) {
  return run.cleared.includes(cell);
}

export function isUsed(run, use) {
  return run.used.includes(use);
}

export function isTradeOpen(run) {
  return !isUsed(run, FLOOR_USES.stoneTrade) && !isUsed(run, FLOOR_USES.itemTrade);
}

export function markUsed(run, use) {
  return { ...run, used: withUnique(run.used, use) };
}

export function startFight(run, roomClass) {
  return markUsed(run, OPTIONAL_FIGHTS[roomClass]);
}

export function resetFight(run, roomClass) {
  return { ...run, used: run.used.filter((use) => use !== OPTIONAL_FIGHTS[roomClass]) };
}

export function isCalm(run, { cell, roomClass }) {
  const fight = OPTIONAL_FIGHTS[roomClass];
  const isWaiting = fight !== undefined && !isUsed(run, fight);
  return isWaiting || isCleared(run, cell);
}

export function doorsOf(run, { doors, cracks }) {
  return isUsed(run, FLOOR_USES.secret) ? { ...doors, ...cracks } : doors;
}

export function brokenTilesOf(run, cell) {
  return run.broken[cell] ?? [];
}

export function recordBroken(run, cell, tileKeys) {
  const tiles = tileKeys.reduce(withUnique, brokenTilesOf(run, cell));
  return { ...run, broken: { ...run.broken, [cell]: tiles } };
}

export function hasCoinFrom(run, cell) {
  return run.coinCells.includes(cell);
}

export function claimCoin(run, cell) {
  return { ...run, coinCells: withUnique(run.coinCells, cell) };
}

export function decideAlly(run, cell) {
  return { ...run, alliesDecided: withUnique(run.alliesDecided, cell) };
}

export function isAllyDecided(run, cell) {
  return run.alliesDecided.includes(cell);
}

export function dropsAt(run, cell) {
  return run.drops[cell] ?? [];
}

export function addDrops(run, cell, drops) {
  return { ...run, drops: { ...run.drops, [cell]: [...dropsAt(run, cell), ...drops] } };
}

export function takeDrop(run, cell, kind) {
  const taken = dropsAt(run, cell).find((drop) => drop.kind === kind);
  if (!taken) return run;
  const left = dropsAt(run, cell).filter((drop) => drop !== taken);
  const stones = kind === REWARD_KINDS.stone ? 1 : 0;
  return {
    ...addToStats(run, { stones }),
    drops: { ...run.drops, [cell]: left },
    bag: addItem(run.bag, taken.id),
  };
}

export function takeTreasure(run, itemId) {
  return { ...markUsed(run, FLOOR_USES.treasure), bag: addItem(run.bag, itemId) };
}

export function harvestBerry(run, berryId) {
  return { ...run, harvested: [...run.harvested, berryId], bag: addItem(run.bag, berryId) };
}

export function recordTrade(run, { use, given, received }) {
  return { ...markUsed(run, use), bag: addItem(given.reduce(removeItem, run.bag), received) };
}

export function returnItem(run, itemId) {
  return itemId === null ? run : { ...run, bag: addItem(run.bag, itemId) };
}

export function recordEquip(run, { equipped, returned }) {
  const bag = equipped === null ? run.bag : removeItem(run.bag, equipped);
  return returnItem({ ...run, bag }, returned);
}

export function recordRevive(run) {
  return { ...run, bag: removeItem(run.bag, REVIVE_ID) };
}

export function recordEvolution(run, { fromId, toId, stoneType }) {
  return {
    ...addToStats(run, { evolutions: 1 }),
    bag: removeItem(run.bag, stoneType),
    evolved: [...run.evolved, fromId],
    roster: withUnique(run.roster, toId),
  };
}

export function useRest(run) {
  return { ...run, restUsed: true };
}

export function nextFloor(run, startCell) {
  return { ...run, floor: run.floor + 1, ...freshFloor(startCell) };
}
