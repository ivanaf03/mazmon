import { pickOne } from '../random/pick.js';
import { describeAddedRoom, emptySpots } from './emptySpots.js';
import { ROOM_CLASSES, oppositeSide } from './layout.js';

const MINIMUM_NEIGHBORS = 2;

function bestSpots(spots) {
  const most = Math.max(...spots.map(({ neighbors }) => neighbors.length));
  if (most < MINIMUM_NEIGHBORS) return [];
  return spots.filter(({ neighbors }) => neighbors.length === most);
}

export function addSecretRoom({ grid, rooms }, roll) {
  const spots = bestSpots(emptySpots(grid, rooms));
  if (spots.length === 0) return rooms.map((room) => ({ ...room, cracks: {} }));
  const spot = pickOne(spots, roll);
  const crackOf = new Map(
    spot.neighbors.map(({ side, room }) => [room.cell, { [oppositeSide(side)]: spot.cell }]),
  );
  const secret = describeAddedRoom(grid, spot, {
    roomClass: ROOM_CLASSES.secret,
    distance: Math.max(...spot.neighbors.map(({ room }) => room.distance)),
  });
  return [
    ...rooms.map((room) => ({ ...room, cracks: crackOf.get(room.cell) ?? {} })),
    { ...secret, cracks: {} },
  ];
}
