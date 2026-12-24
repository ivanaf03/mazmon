function withUnique(list, value) {
  return list.includes(value) ? list : [...list, value];
}

function freshFloor(startCell) {
  return { currentRoom: startCell, visited: [startCell], cleared: [], broken: {}, restUsed: false };
}

export function createRun({ seed, startCell, health }) {
  return { seed, floor: 1, ...freshFloor(startCell), health };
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

export function setHealth(run, health) {
  return { ...run, health };
}

export function useRest(run, { amount, maxHealth }) {
  if (run.restUsed) return run;
  return { ...run, health: Math.min(maxHealth, run.health + amount), restUsed: true };
}

export function nextFloor(run, startCell) {
  return { ...run, floor: run.floor + 1, ...freshFloor(startCell) };
}
