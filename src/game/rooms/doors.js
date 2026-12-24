import { doorChanges, doorStates } from '../../core/rooms/doors.js';

export function createDoors(room, { layout, sides }) {
  let locked = null;
  return {
    lock(shouldLock) {
      if (locked === shouldLock) return;
      locked = shouldLock;
      room.change(layout.outerLayer, doorChanges(layout.doors, doorStates(sides, shouldLock)));
    },
  };
}
