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
    restUsed: false,
  };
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
    stats: { defeated: 0, recruited: 0, bosses: 0, guardians: 0, damageDealt: 0, damageTaken: 0 },
    elapsedMs: 0,
  };
}

export function recordProgress(run, { team, rolls, elapsedMs }) {
  return { ...run, team, rolls, elapsedMs };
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

export function countGuardian(run) {
  return addToStats(run, { guardians: 1 });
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

export function useRest(run, ratio) {
  if (run.restUsed) return run;
  return { ...run, team: healLiving(run.team, ratio), restUsed: true };
}

export function nextFloor(run, { startCell, allyMisses }) {
  return { ...run, floor: run.floor + 1, allyMisses, ...freshFloor(startCell) };
}
