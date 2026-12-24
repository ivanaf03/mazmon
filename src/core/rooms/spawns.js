import { DOOR_STATES, middleTile } from './doors.js';

function shuffled(list, roll) {
  const copy = [...list];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const other = Math.floor(roll() * (index + 1));
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
}

export function spawnsNamed(spawns, name) {
  return spawns.filter((spawn) => spawn.name === name);
}

export function pickSpawns(spawns, { name, count }, roll) {
  return shuffled(spawnsNamed(spawns, name), roll).slice(0, count);
}

export function entryTile(layout, sides, entrySide = null) {
  const used = entrySide ?? layout.entryOrder.find((side) => sides[side] !== DOOR_STATES.wall);
  const door = layout.doors[used ?? layout.entryOrder[0]];
  const tile = middleTile(door);
  return { x: tile.x + door.inward.x, y: tile.y + door.inward.y };
}
