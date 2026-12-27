import { pickOne } from '../random/pick.js';
import { describeAddedRoom, emptySpots } from './emptySpots.js';
import { ROOM_CLASSES, oppositeSide } from './layout.js';

function withDoor(room, side, cell) {
  return { ...room, doors: { ...room.doors, [side]: cell } };
}

export function addElderRoom({ grid, rooms }, { elderChance }, roll) {
  if (roll() >= elderChance) return rooms;
  const spots = emptySpots(grid, rooms).filter(({ neighbors }) => neighbors.length === 1);
  if (spots.length === 0) return rooms;
  const spot = pickOne(spots, roll);
  const [{ side, room: host }] = spot.neighbors;
  const elder = describeAddedRoom(grid, spot, {
    roomClass: ROOM_CLASSES.elder,
    distance: host.distance + 1,
  });
  return [
    ...rooms.map((room) => (room === host ? withDoor(room, oppositeSide(side), spot.cell) : room)),
    elder,
  ];
}
