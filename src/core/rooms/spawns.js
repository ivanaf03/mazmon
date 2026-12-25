import { DOOR_STATES, middleTile } from './doors.js';

export function spawnsNamed(spawns, name) {
  return spawns.filter((spawn) => spawn.name === name);
}

export function entryTile(layout, sides, entrySide = null) {
  const used = entrySide ?? layout.entryOrder.find((side) => sides[side] !== DOOR_STATES.wall);
  const door = layout.doors[used ?? layout.entryOrder[0]];
  const tile = middleTile(door);
  return { x: tile.x + door.inward.x, y: tile.y + door.inward.y };
}
