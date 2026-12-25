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
    restUsed: false,
  };
}

export function createRun({ seed, startCell, team }) {
  return { seed, floor: 1, ...freshFloor(startCell), team };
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

export function decideAlly(run, cell) {
  return { ...run, alliesDecided: withUnique(run.alliesDecided, cell) };
}

export function isAllyDecided(run, cell) {
  return run.alliesDecided.includes(cell);
}

export function setTeam(run, team) {
  return { ...run, team };
}

export function useRest(run, ratio) {
  if (run.restUsed) return run;
  return { ...run, team: healLiving(run.team, ratio), restUsed: true };
}

export function nextFloor(run, startCell) {
  return { ...run, floor: run.floor + 1, ...freshFloor(startCell) };
}
