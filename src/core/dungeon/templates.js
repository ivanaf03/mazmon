export function combatTemplates(rooms, layout) {
  return rooms
    .filter((room) => room.roomClass === layout.combatClass && !room.scenery)
    .map((room) => ({ id: room.id }));
}
