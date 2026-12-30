import { roomOf } from '../dungeon/floorPlan.js';
import { ROOM_CLASSES } from '../dungeon/layout.js';
import {
  FLOOR_USES,
  doorsOf,
  dropsAt,
  isAllyDecided,
  isCalm,
  isCleared,
  isTradeOpen,
  isUsed,
} from './runState.js';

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
  treasure: 'treasure',
  trade: 'trade',
  horde: 'horde',
  altar: 'altar',
  dojo: 'dojo',
  lookout: 'lookout',
  garden: 'garden',
  champion: 'champion',
  nest: 'nest',
});

const UNCOUNTED_CLASSES = [ROOM_CLASSES.secret, ROOM_CLASSES.legend, ROOM_CLASSES.champion];
const HERE = [MAP_STATES.current, MAP_STATES.combat];

function stateOf(run, room) {
  if (room.cell === run.currentRoom)
    return isCalm(run, room) ? MAP_STATES.current : MAP_STATES.combat;
  return isCleared(run, room.cell) ? MAP_STATES.cleared : MAP_STATES.unexplored;
}

function pendingAllyAt(run, { cell, roomClass, ally }) {
  const isUnpaid = roomClass === ROOM_CLASSES.altar && !isUsed(run, FLOOR_USES.altar);
  return ally !== null && !isUnpaid && !isAllyDecided(run, cell);
}

function isChampionMet(run, { cell, roomClass }) {
  const isFinished = isCleared(run, cell) && isAllyDecided(run, cell);
  return roomClass === ROOM_CLASSES.champion && run.visited.includes(cell) && !isFinished;
}

function markersOf(run, room) {
  const { cell, roomClass } = room;
  const cleared = isCleared(run, cell);
  const isFinale = roomClass === ROOM_CLASSES.boss;
  const awaits = (awaitedClass) => roomClass === awaitedClass && !cleared;
  const isPresent = {
    [MAP_MARKERS.boss]: awaits(ROOM_CLASSES.boss),
    [MAP_MARKERS.guardian]: awaits(ROOM_CLASSES.guardian),
    [MAP_MARKERS.exit]: isFinale && cleared,
    [MAP_MARKERS.rest]: roomClass === ROOM_CLASSES.rest && !run.restUsed,
    [MAP_MARKERS.item]: awaits(ROOM_CLASSES.stone) || dropsAt(run, cell).length > 0,
    [MAP_MARKERS.ally]: awaits(ROOM_CLASSES.ally) || (cleared && pendingAllyAt(run, room)),
    [MAP_MARKERS.treasure]:
      roomClass === ROOM_CLASSES.treasure && !isUsed(run, FLOOR_USES.treasure),
    [MAP_MARKERS.trade]: roomClass === ROOM_CLASSES.trade && isTradeOpen(run),
    [MAP_MARKERS.horde]: awaits(ROOM_CLASSES.horde),
    [MAP_MARKERS.altar]: roomClass === ROOM_CLASSES.altar && !isUsed(run, FLOOR_USES.altar),
    [MAP_MARKERS.dojo]: awaits(ROOM_CLASSES.dojo),
    [MAP_MARKERS.lookout]: roomClass === ROOM_CLASSES.lookout && !isUsed(run, FLOOR_USES.lookout),
    [MAP_MARKERS.garden]: roomClass === ROOM_CLASSES.garden && !isUsed(run, FLOOR_USES.garden),
    [MAP_MARKERS.champion]: isChampionMet(run, room),
    [MAP_MARKERS.nest]: awaits(ROOM_CLASSES.nest),
  };
  return Object.values(MAP_MARKERS).filter((marker) => isPresent[marker]);
}

function neighborsOf(plan, run, cell) {
  return Object.values(doorsOf(run, roomOf(plan, cell)));
}

function knownCells(plan, run) {
  if (!isUsed(run, FLOOR_USES.lookout)) return run.visited;
  const seen = plan.rooms.filter(({ roomClass }) => roomClass !== ROOM_CLASSES.secret);
  return [...new Set([...run.visited, ...seen.map(({ cell }) => cell)])];
}

function revealedCells(plan, run) {
  const known = knownCells(plan, run);
  return [...new Set([...known, ...known.flatMap((cell) => neighborsOf(plan, run, cell))])];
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
  return { x: room.x, y: room.y, state: stateOf(run, room), markers: markersOf(run, room) };
}

export function minimapCells(plan, run) {
  return revealedCells(plan, run).map((cell) => cellView(plan, run, cell));
}

export function doorPreviews(plan, run) {
  return Object.entries(doorsOf(run, roomOf(plan, run.currentRoom))).map(([side, cell]) => ({
    side,
    cell: cellView(plan, run, cell),
  }));
}

export function minimapLinks(plan, run) {
  const positionOf = (cell) => {
    const { x, y } = roomOf(plan, cell);
    return { x, y };
  };
  const isVisited = (cell) => run.visited.includes(cell);
  const linkBetween = (cell, neighbor) => {
    const isEntrance = isVisited(cell) !== isVisited(neighbor);
    const [from, to] = isVisited(neighbor) ? [neighbor, cell] : [cell, neighbor];
    return { from: positionOf(from), to: positionOf(to), isEntrance };
  };
  const known = knownCells(plan, run);
  return known.flatMap((cell) =>
    neighborsOf(plan, run, cell)
      .filter((neighbor) => cell < neighbor || !known.includes(neighbor))
      .map((neighbor) => linkBetween(cell, neighbor)),
  );
}

export function floorProgress(plan, run) {
  const counted = plan.rooms.filter(({ roomClass }) => !UNCOUNTED_CLASSES.includes(roomClass));
  const cleared = counted.filter(({ cell }) => isCleared(run, cell));
  return { cleared: cleared.length, total: counted.length };
}
