import { shuffle } from '../random/pick.js';
import { ROOM_CLASSES } from './layout.js';

function neighborCells(room) {
  return Object.values(room.doors);
}

function placementCost(room, { minimumGuardianDistance }) {
  const blocksTheWay = neighborCells(room).length > 1 ? 1 : 0;
  const isTooClose = room.distance < minimumGuardianDistance ? 2 : 0;
  return blocksTheWay + isTooClose;
}

function pickGuardianRooms(rooms, count, rules, roll) {
  const ranked = shuffle(rooms, roll).sort(
    (first, second) => placementCost(first, rules) - placementCost(second, rules),
  );
  const apart = ranked.reduce((chosen, room) => {
    const touches = chosen.some((other) => neighborCells(other).includes(room.cell));
    return touches ? chosen : [...chosen, room];
  }, []);
  const rest = ranked.filter((room) => !apart.includes(room));
  return new Set([...apart, ...rest].slice(0, count));
}

function rollRewardClass({ stoneChance, allyChance }, roll) {
  const value = roll();
  if (value < stoneChance) return ROOM_CLASSES.stone;
  return value < stoneChance + allyChance ? ROOM_CLASSES.ally : ROOM_CLASSES.combat;
}

export function assignSpecialRooms(rooms, { guardianCount, rules }, roll) {
  const isCombat = (room) => room.roomClass === ROOM_CLASSES.combat;
  const guardians = pickGuardianRooms(rooms.filter(isCombat), guardianCount, rules, roll);
  return rooms.map((room) => {
    if (!isCombat(room)) return room;
    const roomClass = guardians.has(room) ? ROOM_CLASSES.guardian : rollRewardClass(rules, roll);
    return { ...room, roomClass };
  });
}
