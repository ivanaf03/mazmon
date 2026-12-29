import { pickOne } from '../random/pick.js';
import { describeAddedRoom, emptySpots } from './emptySpots.js';
import { ROOM_CLASSES, oppositeSide } from './layout.js';

const LONELY_CLASSES = [ROOM_CLASSES.secret, ROOM_CLASSES.legend];

function withDoor(room, side, cell) {
  return { ...room, doors: { ...room.doors, [side]: cell } };
}

function canHost(neighbors) {
  return neighbors.length === 1 && !LONELY_CLASSES.includes(neighbors[0].room.roomClass);
}

export function addRareRoom({ grid, floor, rooms }, { roomClass, chance, fromFloor }, roll) {
  if (floor < fromFloor || roll() >= chance) return rooms;
  const spots = emptySpots(grid, rooms).filter(({ neighbors }) => canHost(neighbors));
  if (spots.length === 0) return rooms;
  const spot = pickOne(spots, roll);
  const [{ side, room: host }] = spot.neighbors;
  const added = describeAddedRoom(grid, spot, { roomClass, distance: host.distance + 1 });
  return [
    ...rooms.map((room) => (room === host ? withDoor(room, oppositeSide(side), spot.cell) : room)),
    { ...added, cracks: {} },
  ];
}
