import { fillTemplate } from '../ui/format.js';
import { describeEffects } from '../ui/itemText.js';

const MOVE_SEPARATOR = ' / ';
const FLOOR_SEPARATOR = '-';

export function createSetupDescriptions({ pokedex, text }) {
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

  function heldItemOption(itemId) {
    if (itemId === null) return { label: roomText.noHeldItem };
    const item = pokedex.getItem(itemId);
    const detail = describeEffects(item, { text, typeChart: pokedex.typeChart });
    return { label: item.name, detail };
  }

  function heldItem(itemId) {
    const { label, detail } = heldItemOption(itemId);
    if (!detail) return label;
    return fillTemplate(roomText.heldItemDescription, { name: label, effect: detail });
  }

  function roomOption(roomId) {
    if (roomId === null) return { label: roomText.anyRoom };
    const { name, roomClass } = pokedex.getRoom(roomId);
    return {
      label: fillTemplate(roomText.roomDescription, {
        name,
        roomClass: roomText.roomClasses[roomClass],
      }),
    };
  }

  function environmentOption(environmentId, { enemyId }) {
    if (environmentId !== null) return { label: pokedex.getEnvironment(environmentId).name };
    const [enemyType] = pokedex.getPokemon(enemyId).types;
    const { name } = pokedex.environmentForType(enemyType);
    return { label: fillTemplate(roomText.environmentByEnemy, { name }) };
  }

  function boss(bossId) {
    if (bossId === null) return roomText.noBoss;
    const entry = pokedex.getPokemon(bossId);
    const { floors } = pokedex.getBoss(bossId);
    return fillTemplate(roomText.bossDescription, {
      number: entry.id,
      name: entry.name,
      floors: floors.join(FLOOR_SEPARATOR),
    });
  }

  return { pokemon, heldItem, heldItemOption, roomOption, environmentOption, boss };
}
