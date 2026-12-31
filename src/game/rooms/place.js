import { ROOM_CLASSES } from '../../core/dungeon/layout.js';
import { pickHome } from '../../core/dungeon/places.js';
import { pickOne } from '../../core/random/pick.js';
import { sidesFromMask } from '../../core/rooms/doors.js';

export const ALL_DOORS_MASK = 0b1111;

export function sideNames(layout) {
  return Object.keys(layout.doors);
}

function roomIn(pokedex, environment, roll) {
  const fights = pokedex
    .roomsOfClass(ROOM_CLASSES.combat)
    .filter((room) => room.environment === environment.id);
  return pickOne(fights.length > 0 ? fights : pokedex.roomsOfClass(ROOM_CLASSES.rest), roll);
}

function chooseRoom(pokedex, { roomId, environmentId, enemyType }, roll) {
  if (roomId) return pokedex.getRoom(roomId);
  if (environmentId) return roomIn(pokedex, pokedex.getEnvironment(environmentId), roll);
  return pickHome(pokedex.roomsOfClass(ROOM_CLASSES.combat), enemyType, roll);
}

export function choosePlace({ pokedex, layout, setup }, roll) {
  const [enemyType] = pokedex.getPokemon(setup.enemyId).types;
  const room = chooseRoom(pokedex, { ...setup, enemyType }, roll);
  const environmentId = room.environment ?? setup.environmentId;
  const environment = environmentId
    ? pokedex.getEnvironment(environmentId)
    : pokedex.environmentForType(enemyType);
  return { room, environment, sides: sidesFromMask(sideNames(layout), setup.doorMask) };
}
