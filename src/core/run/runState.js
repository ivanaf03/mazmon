import { EMPTY_BAG, addItem, removeItem } from './bag.js';
import { REVIVE_ID } from './revives.js';
import { healLiving } from './team.js';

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
    stoneDrops: {},
    reviveDrops: [],
    restUsed: false,
  };
}

function highestLevelOf(team) {
  return Math.max(...team.members.map((member) => member.level));
}

export function createRun({ seed, startCell, team }) {
  return {
    seed,
    floor: 1,
    allyMisses: 0,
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

export function dropStone(run, cell, type) {
  return { ...run, stoneDrops: { ...run.stoneDrops, [cell]: type } };
}

export function stoneAt(run, cell) {
  return run.stoneDrops[cell] ?? null;
}

export function takeStone(run, cell) {
  const { [cell]: type, ...stoneDrops } = run.stoneDrops;
  if (type === undefined) return run;
  return { ...addToStats(run, { stones: 1 }), stoneDrops, bag: addItem(run.bag, type) };
}

export function dropRevive(run, cell) {
  return { ...run, reviveDrops: withUnique(run.reviveDrops, cell) };
}

export function hasReviveAt(run, cell) {
  return run.reviveDrops.includes(cell);
}

export function takeRevive(run, cell) {
  if (!hasReviveAt(run, cell)) return run;
  const reviveDrops = run.reviveDrops.filter((dropCell) => dropCell !== cell);
  return { ...run, reviveDrops, bag: addItem(run.bag, REVIVE_ID) };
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

export function useRest(run, ratio) {
  if (run.restUsed) return run;
  return { ...run, team: healLiving(run.team, ratio), restUsed: true };
}

export function nextFloor(run, { startCell, allyMisses }) {
  return { ...run, floor: run.floor + 1, allyMisses, ...freshFloor(startCell) };
}
