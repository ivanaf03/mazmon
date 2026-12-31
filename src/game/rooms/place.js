import { ROOM_CLASSES } from '../../core/dungeon/layout.js';
import { pickHome } from '../../core/dungeon/places.js';
import { pickOne } from '../../core/random/pick.js';
import { sidesFromMask } from '../../core/rooms/doors.js';

export const ALL_DOORS_MASK = 0b1111;

export function sideNames(layout) {
  return Object.keys(layout.doors);
}

function roomIn(pokedex, environmentId, roll) {
  const rooms = pokedex.allRooms().filter(({ environment }) => environment === environmentId);
  const fights = rooms.filter(({ roomClass }) => roomClass === ROOM_CLASSES.combat);
  return pickOne(fights.length > 0 ? fights : rooms, roll);
}

function chooseRoom(pokedex, { roomId, environmentId, enemyId }, roll) {
  if (roomId) return pokedex.getRoom(roomId);
  if (environmentId) return roomIn(pokedex, environmentId, roll);
  const [enemyType] = pokedex.getPokemon(enemyId).types;
  return pickHome(pokedex.roomsOfClass(ROOM_CLASSES.combat), enemyType, roll);
}

export function choosePlace({ pokedex, layout, setup }, roll) {
  const room = chooseRoom(pokedex, setup, roll);
  const environment = pokedex.getEnvironment(room.environment);
  return { room, environment, sides: sidesFromMask(sideNames(layout), setup.doorMask) };
}
