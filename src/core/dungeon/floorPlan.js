import { floorRandom } from '../random/rng.js';
import { createAllyRollers } from '../recruit/recruit.js';
import { floorExperience } from '../run/experience.js';
import { encounterPokemonIds, generateEncounters, waveEnemyIds } from './encounters.js';
import { draftBosses } from './finale.js';
import { ROOM_CLASSES, generateLayout } from './layout.js';
import { assignRoomLevels, floorProgress, startLevelOf } from './levels.js';
import { addRareRoom } from './rareRoom.js';
import { planRewards } from './rewards.js';
import { addSecretRoom } from './secretRoom.js';
import { assignSpecialRooms } from './specialRooms.js';

const FIGHT_CLASSES = [ROOM_CLASSES.combat, ROOM_CLASSES.guardian, ROOM_CLASSES.horde];
const FIXED_CLASSES = [
  ROOM_CLASSES.start,
  ROOM_CLASSES.rest,
  ROOM_CLASSES.boss,
  ROOM_CLASSES.legend,
  ROOM_CLASSES.champion,
];

const isFight = ({ roomClass }) => FIGHT_CLASSES.includes(roomClass);
const isGuardian = ({ roomClass }) => roomClass === ROOM_CLASSES.guardian;
const isHorde = ({ roomClass }) => roomClass === ROOM_CLASSES.horde;

function neighborLookup(rooms) {
  const doorsByCell = new Map(rooms.map((room) => [room.cell, Object.values(room.doors)]));
  return (cell) => doorsByCell.get(cell) ?? [];
}

function addHiddenRooms({ grid, floor, rooms }, { legend, champion }, random) {
  const withLegend = addRareRoom(
    { grid, floor, rooms },
    { roomClass: ROOM_CLASSES.legend, ...legend },
    random.legend,
  );
  const withSecret = addSecretRoom({ grid, rooms: withLegend }, random.secret);
  return addRareRoom(
    { grid, floor, rooms: withSecret },
    { roomClass: ROOM_CLASSES.champion, ...champion },
    random.champion,
  );
}

function allyTypeLookup(rewardsByCell, pokemonOf) {
  return (cell) => {
    const { ally } = rewardsByCell.get(cell);
    return ally === null ? null : pokemonOf(ally).types;
  };
}

function shareExperience(encounters, { bossCount, startLevel, bossLevel, guardians }, rules) {
  const total = floorExperience({ startLevel, bossLevel }, rules);
  const enemyLevels = encounters.reduce(
    (sum, encounter) => sum + encounter.level * waveEnemyIds(encounter).length,
    0,
  );
  return {
    perEnemyLevel: total.rooms / enemyLevels,
    perGuardian: total.rooms * guardians.experienceShare,
    perBoss: total.bosses / bossCount,
  };
}

export function generateFloorPlan(context) {
  const { seed, floor, floors, rules, pool, places } = context;
  const { legends, allies, rewards, roleOf } = context;
  const settings = floors[floor - 1];
  const random = floorRandom(seed, floor);
  const layout = generateLayout({ ...rules.layout, roomCount: settings.rooms }, random.map);
  const placed = assignSpecialRooms(
    layout.rooms,
    { floor, guardianCount: settings.guardians, rules: rules.specials },
    random.specials,
  );
  const { grid } = layout;
  const rooms = addHiddenRooms({ grid, floor, rooms: placed }, rules.specials.rareRooms, random);
  const leveledRooms = rooms.filter((room) => !FIXED_CLASSES.includes(room.roomClass));
  const roomLevels = assignRoomLevels(leveledRooms, settings.levels);
  const rewardsByCell = planRewards(
    rooms,
    { rules: rewards, rollers: createAllyRollers({ pool, legends, floor, floors }, allies) },
    random.allies,
  );
  const encounters = generateEncounters(
    {
      rooms: rooms.filter(isFight),
      levelOf: (cell) => roomLevels.get(cell),
      pool,
      strength: settings.strength,
      places,
      allyTypesOf: allyTypeLookup(rewardsByCell, context.pokemonOf),
      rules: rules.encounters,
      guardians: rules.guardians,
      horde: rules.horde,
      isGuardian,
      isHorde,
      progress: floorProgress(floor, floors.length),
      roleOf,
      neighborsOf: neighborLookup(rooms),
    },
    random.encounters,
  );
  const hordeCells = rooms.filter(isHorde).map(({ cell }) => cell);
  const requiredFights = encounters.filter(({ cell }) => !hordeCells.includes(cell));
  const byCell = new Map(encounters.map((encounter) => [encounter.cell, encounter]));
  const bosses = draftBosses(context)[floor - 1];
  const progress = {
    bossCount: bosses.length,
    startLevel: startLevelOf(floors, floor),
    bossLevel: settings.levels.boss,
    guardians: rules.guardians,
  };
  return {
    seed,
    floor,
    environment: settings.environment,
    levels: settings.levels,
    experience: shareExperience(requiredFights, progress, context.experience),
    grid,
    startCell: layout.startCell,
    bosses,
    rooms: rooms.map((room) => ({
      ...room,
      level: roomLevels.get(room.cell) ?? settings.levels.boss,
      encounter: byCell.get(room.cell) ?? null,
      ...rewardsByCell.get(room.cell),
    })),
  };
}

export function roomOf(plan, cell) {
  return plan.rooms.find((room) => room.cell === cell);
}

export function enemyIdsOf(plan) {
  const roomEnemies = plan.rooms.flatMap((room) =>
    room.encounter ? encounterPokemonIds(room.encounter) : [],
  );
  return [...new Set(roomEnemies)];
}

export function allyIdsOf(plan) {
  return [...new Set(plan.rooms.map((room) => room.ally).filter((ally) => ally !== null))];
}
