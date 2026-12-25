import { roomOf } from '../dungeon/floorPlan.js';

export const MINIMAP_STATES = Object.freeze({
  current: 'current',
  visited: 'visited',
  seen: 'seen',
});

function stateOf(run, cell) {
  if (cell === run.currentRoom) return MINIMAP_STATES.current;
  if (run.visited.includes(cell)) return MINIMAP_STATES.visited;
  return MINIMAP_STATES.seen;
}

function revealedCells(plan, run) {
  const neighbors = run.visited.flatMap((cell) => Object.values(roomOf(plan, cell).doors));
  return [...new Set([...run.visited, ...neighbors])];
}

export function minimapCells(plan, run) {
  return revealedCells(plan, run).map((cell) => {
    const room = roomOf(plan, cell);
    return { x: room.x, y: room.y, roomClass: room.roomClass, state: stateOf(run, cell) };
  });
}
