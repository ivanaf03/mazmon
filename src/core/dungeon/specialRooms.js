import { shuffle } from '../random/pick.js';
import { ROOM_CLASSES } from './layout.js';

function neighborCells(room) {
  return Object.values(room.doors);
}

function placementCost(room, minimumDistance) {
  const blocksTheWay = neighborCells(room).length > 1 ? 1 : 0;
  const isTooClose = room.distance < minimumDistance ? 2 : 0;
  return blocksTheWay + isTooClose;
}

function rankRooms(rooms, minimumDistance, roll) {
  return shuffle(rooms, roll).sort(
    (first, second) =>
      placementCost(first, minimumDistance) - placementCost(second, minimumDistance),
  );
}

function pickGuardianRooms(rooms, count, { minimumGuardianDistance }, roll) {
  const ranked = rankRooms(rooms, minimumGuardianDistance, roll);
  const apart = ranked.reduce((chosen, room) => {
    const touches = chosen.some((other) => neighborCells(other).includes(room.cell));
    return touches ? chosen : [...chosen, room];
  }, []);
  const rest = ranked.filter((room) => !apart.includes(room));
  return [...apart, ...rest].slice(0, count);
}

function draftExtras({ floor, rules }, roll) {
  return Object.entries(rules.extras)
    .filter(([, { fromFloor }]) => floor >= fromFloor)
    .filter(([, { chance }]) => roll() < chance)
    .map(([roomClass]) => roomClass);
}

function placeExtras(rooms, { floor, rules }, roll) {
  const ranked = rankRooms(rooms, 0, roll);
  return draftExtras({ floor, rules }, roll)
    .slice(0, ranked.length)
    .map((roomClass, index) => [ranked[index].cell, roomClass]);
}

function rollRewardClass({ stoneChance, allyChance }, roll) {
  const value = roll();
  if (value < stoneChance) return ROOM_CLASSES.stone;
  return value < stoneChance + allyChance ? ROOM_CLASSES.ally : ROOM_CLASSES.combat;
}

export function assignSpecialRooms(rooms, { floor, guardianCount, rules }, roll) {
  const isCombat = (room) => room.roomClass === ROOM_CLASSES.combat;
  const fights = rooms.filter(isCombat);
  const guardians = pickGuardianRooms(fights, guardianCount, rules, roll);
  const free = fights.filter((room) => !guardians.includes(room));
  const classes = new Map([
    ...guardians.map(({ cell }) => [cell, ROOM_CLASSES.guardian]),
    ...placeExtras(free, { floor, rules }, roll),
  ]);
  return rooms.map((room) => {
    if (!isCombat(room)) return room;
    return { ...room, roomClass: classes.get(room.cell) ?? rollRewardClass(rules, roll) };
  });
}
