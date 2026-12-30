import { pickOne } from '../random/pick.js';

export const ROOM_CLASSES = Object.freeze({
  start: 'start',
  combat: 'combat',
  rest: 'rest',
  boss: 'boss',
  guardian: 'guardian',
  stone: 'stone',
  ally: 'ally',
  treasure: 'treasure',
  trade: 'trade',
  horde: 'horde',
  altar: 'altar',
  secret: 'secret',
  dojo: 'dojo',
  lookout: 'lookout',
  legend: 'legend',
  champion: 'champion',
  garden: 'garden',
  nest: 'nest',
});

const STEPS = Object.freeze({
  north: { x: 0, y: -1 },
  east: { x: 1, y: 0 },
  south: { x: 0, y: 1 },
  west: { x: -1, y: 0 },
});

const OPPOSITE_SIDES = Object.freeze({
  north: 'south',
  east: 'west',
  south: 'north',
  west: 'east',
});

const MINIMUM_DEAD_ENDS = 2;

export function oppositeSide(side) {
  return OPPOSITE_SIDES[side];
}

function cellOf(grid, x, y) {
  return y * grid.width + x;
}

export function positionOf(grid, cell) {
  return { x: cell % grid.width, y: Math.floor(cell / grid.width) };
}

function isOnGrid(grid, { x, y }) {
  return x >= 0 && y >= 0 && x < grid.width && y < grid.height;
}

export function neighborsOf(grid, cell) {
  const position = positionOf(grid, cell);
  return Object.entries(STEPS).flatMap(([side, step]) => {
    const next = { x: position.x + step.x, y: position.y + step.y };
    return isOnGrid(grid, next) ? [{ side, cell: cellOf(grid, next.x, next.y) }] : [];
  });
}

function occupiedNeighbors(grid, cell, distances) {
  return neighborsOf(grid, cell).filter((neighbor) => distances.has(neighbor.cell));
}

function canGrowInto(grid, cell, distances) {
  return !distances.has(cell) && occupiedNeighbors(grid, cell, distances).length === 1;
}

function growRooms(rules, roll) {
  const { grid, roomCount, branchSkipChance } = rules;
  const start = cellOf(grid, rules.startCell.x, rules.startCell.y);
  const distances = new Map([[start, 0]]);
  const queue = [start];
  while (queue.length > 0 && distances.size < roomCount) {
    const current = queue.shift();
    for (const { cell } of neighborsOf(grid, current)) {
      if (distances.size >= roomCount) break;
      if (!canGrowInto(grid, cell, distances) || roll() < branchSkipChance) continue;
      distances.set(cell, distances.get(current) + 1);
      queue.push(cell);
    }
  }
  return { start, distances };
}

function deadEndsOf(grid, { start, distances }) {
  return [...distances.keys()].filter(
    (cell) => cell !== start && occupiedNeighbors(grid, cell, distances).length === 1,
  );
}

function farthestOf(cells, distances) {
  return cells.reduce((best, cell) => (distances.get(cell) > distances.get(best) ? cell : best));
}

function describeRoom(grid, { cell, distance, roomClass, distances }) {
  const doors = occupiedNeighbors(grid, cell, distances).map((neighbor) => [
    neighbor.side,
    neighbor.cell,
  ]);
  return { cell, ...positionOf(grid, cell), distance, roomClass, doors: Object.fromEntries(doors) };
}

function describeLayout(grid, plan) {
  const { start, finale, rest, distances } = plan;
  const classes = new Map([
    [start, ROOM_CLASSES.start],
    [finale, ROOM_CLASSES.boss],
    [rest, ROOM_CLASSES.rest],
  ]);
  const rooms = [...distances].map(([cell, distance]) =>
    describeRoom(grid, {
      cell,
      distance,
      roomClass: classes.get(cell) ?? ROOM_CLASSES.combat,
      distances,
    }),
  );
  return { grid, startCell: start, finaleCell: finale, restCell: rest, rooms };
}

function tryLayout(rules, roll) {
  const grown = growRooms(rules, roll);
  if (grown.distances.size !== rules.roomCount) return null;
  const deadEnds = deadEndsOf(rules.grid, grown);
  if (deadEnds.length < MINIMUM_DEAD_ENDS) return null;
  const finale = farthestOf(deadEnds, grown.distances);
  if (grown.distances.get(finale) < rules.minBossDistance) return null;
  const rest = pickOne(
    deadEnds.filter((cell) => cell !== finale),
    roll,
  );
  return describeLayout(rules.grid, { ...grown, finale, rest });
}

export function generateLayout(rules, roll) {
  for (let attempt = 0; attempt < rules.maxAttempts; attempt += 1) {
    const layout = tryLayout(rules, roll);
    if (layout) return layout;
  }
  throw new Error(
    `No valid layout of ${rules.roomCount} rooms after ${rules.maxAttempts} attempts`,
  );
}
