const FIRST_LEVEL = 1;

export function startLevelOf(floors, floor) {
  return floors[floor - 2]?.levels.boss ?? FIRST_LEVEL;
}

export function assignRoomLevels(rooms, { first, last }) {
  const distances = rooms.map((room) => room.distance);
  const nearest = Math.min(...distances);
  const span = Math.max(1, Math.max(...distances) - nearest);
  return new Map(
    rooms.map(({ cell, distance }) => [
      cell,
      Math.round(first + ((last - first) * (distance - nearest)) / span),
    ]),
  );
}
