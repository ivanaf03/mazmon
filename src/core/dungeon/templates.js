export function combatTemplates(rooms, layout) {
  return rooms
    .filter((room) => room.roomClass === layout.combatClass)
    .map((room) => ({ id: room.id }));
}
