import { ROOM_CLASSES, neighborsOf, positionOf } from './layout.js';

function emptyCells({ width, height }, occupied) {
  return Array.from({ length: width * height }, (_, cell) => cell).filter(
    (cell) => !occupied.has(cell),
  );
}

export function emptySpots(grid, rooms) {
  const roomByCell = new Map(rooms.map((room) => [room.cell, room]));
  const touching = (cell) =>
    neighborsOf(grid, cell)
      .map(({ side, cell: neighbor }) => ({ side, room: roomByCell.get(neighbor) }))
      .filter(({ room }) => room && room.roomClass !== ROOM_CLASSES.boss);
  return emptyCells(grid, roomByCell).map((cell) => ({ cell, neighbors: touching(cell) }));
}

export function describeAddedRoom(grid, { cell, neighbors }, { roomClass, distance }) {
  return {
    cell,
    ...positionOf(grid, cell),
    distance,
    roomClass,
    doors: Object.fromEntries(neighbors.map(({ side, room }) => [side, room.cell])),
  };
}
