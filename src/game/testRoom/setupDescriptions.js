import { DOOR_STATES, sidesFromMask } from '../../core/rooms/doors.js';
import { sideNames } from '../rooms/place.js';
import { fillTemplate } from '../ui/format.js';

const DOOR_SEPARATOR = ' ';
const MOVE_SEPARATOR = ' / ';
const FLOOR_SEPARATOR = '-';

export function createSetupDescriptions({ pokedex, text, roomLayout }) {
  const roomText = text.testRoom;

  function pokemon(pokemonId) {
    const entry = pokedex.getPokemon(pokemonId);
    const moves = entry.types.map((type) => pokedex.attackForType(type).name);
    return fillTemplate(roomText.pokemon, {
      number: entry.id,
      name: entry.name,
      moves: moves.join(MOVE_SEPARATOR),
    });
  }

  function room(setup) {
    if (!setup.roomId) return roomText.anyRoom;
    const entry = pokedex.getRoom(setup.roomId);
    return fillTemplate(roomText.roomDescription, {
      name: entry.name,
      roomClass: roomText.roomClasses[entry.roomClass],
    });
  }

  function environment(setup) {
    if (setup.environmentId) return pokedex.getEnvironment(setup.environmentId).name;
    const [enemyType] = pokedex.getPokemon(setup.enemyId).types;
    const { name } = pokedex.environmentForType(enemyType);
    return fillTemplate(roomText.environmentByEnemy, { name });
  }

  function doors(setup) {
    const { doorLetters, wallMark } = roomText;
    const sides = sidesFromMask(sideNames(roomLayout), setup.doorMask);
    return Object.entries(sides)
      .map(([side, state]) => (state === DOOR_STATES.wall ? wallMark : doorLetters[side]))
      .join(DOOR_SEPARATOR);
  }

  function boss(setup) {
    if (setup.bossId === null) return roomText.noBoss;
    const entry = pokedex.getPokemon(setup.bossId);
    const { floors } = pokedex.getBoss(setup.bossId);
    return fillTemplate(roomText.bossDescription, {
      number: entry.id,
      name: entry.name,
      floors: floors.join(FLOOR_SEPARATOR),
    });
  }

  const flag = (value) => (value ? roomText.yes : roomText.no);

  return { pokemon, room, environment, doors, boss, flag };
}
