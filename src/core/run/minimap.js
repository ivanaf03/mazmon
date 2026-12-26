import { roomOf } from '../dungeon/floorPlan.js';
import { ROOM_CLASSES } from '../dungeon/layout.js';
import { hasReviveAt, isAllyDecided, isCleared, stoneAt } from './runState.js';

export const MAP_STATES = Object.freeze({
  current: 'current',
  combat: 'combat',
  cleared: 'cleared',
  unexplored: 'unexplored',
});

export const MAP_MARKERS = Object.freeze({
  boss: 'boss',
  guardian: 'guardian',
  exit: 'exit',
  rest: 'rest',
  item: 'item',
  ally: 'ally',
});

const HERE = [MAP_STATES.current, MAP_STATES.combat];

function stateOf(run, cell) {
  const cleared = isCleared(run, cell);
  if (cell === run.currentRoom) return cleared ? MAP_STATES.current : MAP_STATES.combat;
  return cleared ? MAP_STATES.cleared : MAP_STATES.unexplored;
}

function markersOf(run, { cell, roomClass, ally }) {
  const cleared = isCleared(run, cell);
  const isFinale = roomClass === ROOM_CLASSES.boss;
  const awaits = (awaitedClass) => roomClass === awaitedClass && !cleared;
  const isPresent = {
    [MAP_MARKERS.boss]: awaits(ROOM_CLASSES.boss),
    [MAP_MARKERS.guardian]: awaits(ROOM_CLASSES.guardian),
    [MAP_MARKERS.exit]: isFinale && cleared,
    [MAP_MARKERS.rest]: roomClass === ROOM_CLASSES.rest && !run.restUsed,
    [MAP_MARKERS.item]:
      awaits(ROOM_CLASSES.stone) || stoneAt(run, cell) !== null || hasReviveAt(run, cell),
    [MAP_MARKERS.ally]:
      awaits(ROOM_CLASSES.ally) || (cleared && ally !== null && !isAllyDecided(run, cell)),
  };
  return Object.values(MAP_MARKERS).filter((marker) => isPresent[marker]);
}

function neighborsOf(plan, cell) {
  return Object.values(roomOf(plan, cell).doors);
}

function revealedCells(plan, run) {
  return [...new Set([...run.visited, ...run.visited.flatMap((cell) => neighborsOf(plan, cell))])];
}

export function currentCell(cells) {
  return cells.find(({ state }) => HERE.includes(state));
}

export function revealedBounds(cells) {
  const columns = cells.map(({ x }) => x);
  const rows = cells.map(({ y }) => y);
  const x = Math.min(...columns);
  const y = Math.min(...rows);
  return { x, y, columns: Math.max(...columns) - x + 1, rows: Math.max(...rows) - y + 1 };
}

function cellView(plan, run, cell) {
  const room = roomOf(plan, cell);
  return { x: room.x, y: room.y, state: stateOf(run, cell), markers: markersOf(run, room) };
}

export function minimapCells(plan, run) {
  return revealedCells(plan, run).map((cell) => cellView(plan, run, cell));
}

export function doorPreviews(plan, run) {
  return Object.entries(roomOf(plan, run.currentRoom).doors).map(([side, cell]) => ({
    side,
    cell: cellView(plan, run, cell),
  }));
}

export function minimapLinks(plan, run) {
  const positionOf = (cell) => {
    const { x, y } = roomOf(plan, cell);
    return { x, y };
  };
  return run.visited.flatMap((cell) =>
    neighborsOf(plan, cell)
      .filter((neighbor) => cell < neighbor || !run.visited.includes(neighbor))
      .map((neighbor) => ({ from: positionOf(cell), to: positionOf(neighbor) })),
  );
}

export function floorProgress(plan, run) {
  return { cleared: run.cleared.length, total: plan.rooms.length };
}
