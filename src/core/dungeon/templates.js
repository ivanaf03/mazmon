import { spawnsNamed } from '../rooms/spawns.js';
import { readTemplate } from '../rooms/template.js';

export function combatTemplates(rooms, layout) {
  return rooms
    .filter((room) => room.roomClass === layout.combatClass)
    .map((room) => {
      const { spawns } = readTemplate(room.map, layout);
      return { id: room.id, spawnCount: spawnsNamed(spawns, layout.spawnNames.enemy).length };
    });
}
