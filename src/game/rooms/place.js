import { sidesFromMask } from '../../core/rooms/doors.js';

export const ALL_DOORS_MASK = 0b1111;

function pickOne(list, roll) {
  return list[Math.floor(roll() * list.length)];
}

export function sideNames(layout) {
  return Object.keys(layout.doors);
}

export function choosePlace({ pokedex, layout, setup }, roll) {
  const room = setup.roomId
    ? pokedex.getRoom(setup.roomId)
    : pickOne(pokedex.roomsOfClass(layout.combatClass), roll);
  const [enemyType] = pokedex.getPokemon(setup.enemyId).types;
  const environment = setup.environmentId
    ? pokedex.getEnvironment(setup.environmentId)
    : pokedex.environmentForType(enemyType);
  return { room, environment, sides: sidesFromMask(sideNames(layout), setup.doorMask) };
}
