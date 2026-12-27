import { DOOR_STATES, doorChanges, doorStates } from '../../core/rooms/doors.js';
import { centerOf } from '../../core/rooms/tiles.js';

export function doorCenter(room, tiles) {
  const points = tiles.map((tile) => room.toWorld(centerOf(room.model, tile)));
  const sum = points.reduce((total, point) => ({ x: total.x + point.x, y: total.y + point.y }));
  return { x: sum.x / points.length, y: sum.y / points.length };
}

export function openDoorPositions(room, { layout, sides }) {
  return Object.entries(sides)
    .filter(([, state]) => state !== DOOR_STATES.wall)
    .flatMap(([side]) => layout.doors[side].tiles)
    .map((tile) => room.toWorld(centerOf(room.model, tile)));
}

export function createDoors(room, { layout, sides }) {
  let locked = null;
  return {
    lock(shouldLock) {
      if (locked === shouldLock) return;
      locked = shouldLock;
      room.change(layout.outerLayer, doorChanges(layout.doors, doorStates(sides(), shouldLock)));
    },
  };
}
