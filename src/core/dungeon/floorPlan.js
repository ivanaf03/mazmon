import { floorRandom } from '../random/rng.js';
import { createAllyRoller } from '../recruit/recruit.js';
import { floorExperience } from '../run/experience.js';
import { encounterEnemyIds, generateEncounters } from './encounters.js';
import { draftBosses } from './finale.js';
import { ROOM_CLASSES, generateLayout } from './layout.js';
import { assignRoomLevels, startLevelOf } from './levels.js';

function rollAllies({ combatCells, finaleCell }, { pool, allies, misses }, roll) {
  const roller = createAllyRoller(pool, allies);
  const rolled = new Map();
  let streak = misses;
  for (const cell of combatCells) {
    const chance = Math.min(1, allies.chance + streak * allies.chanceStep);
    const ally = roller.rollAlly(roll, chance);
    rolled.set(cell, ally);
    streak = ally === null ? streak + 1 : 0;
  }
  rolled.set(finaleCell, roller.rollGuaranteedAlly(roll));
  return { rolled, streak };
}

function neighborLookup(rooms) {
  const doorsByCell = new Map(rooms.map((room) => [room.cell, Object.values(room.doors)]));
  return (cell) => doorsByCell.get(cell) ?? [];
}

function shareExperience(encounters, { bossCount, startLevel, bossLevel }, rules) {
  const total = floorExperience({ startLevel, bossLevel }, rules);
  const enemyLevels = encounters.reduce(
    (sum, encounter) => sum + encounter.level * encounterEnemyIds(encounter).length,
    0,
  );
  return { perEnemyLevel: total.rooms / enemyLevels, perBoss: total.bosses / bossCount };
}

export function generateFloorPlan(context) {
  const { seed, floor, floors, rules, pool, templates, allies, allyMisses, roleOf } = context;
  const settings = floors[floor - 1];
  const random = floorRandom(seed, floor);
  const layout = generateLayout({ ...rules.layout, roomCount: settings.rooms }, random.map);
  const combatRooms = layout.rooms.filter((room) => room.roomClass === ROOM_CLASSES.combat);
  const cells = combatRooms.map((room) => room.cell);
  const roomLevels = assignRoomLevels(combatRooms, settings.levels);
  const encounters = generateEncounters(
    {
      cells,
      levelOf: (cell) => roomLevels.get(cell),
      pool,
      templates,
      rules: rules.encounters,
      roleOf,
      neighborsOf: neighborLookup(layout.rooms),
    },
    random.encounters,
  );
  const byCell = new Map(encounters.map((encounter) => [encounter.cell, encounter]));
  const allyRolls = rollAllies(
    { combatCells: cells, finaleCell: layout.finaleCell },
    { pool, allies, misses: allyMisses },
    random.allies,
  );
  const bosses = draftBosses(context)[floor - 1];
  const progress = {
    bossCount: bosses.length,
    startLevel: startLevelOf(floors, floor),
    bossLevel: settings.levels.boss,
  };
  return {
    seed,
    floor,
    environment: settings.environment,
    levels: settings.levels,
    experience: shareExperience(encounters, progress, context.experience),
    grid: layout.grid,
    startCell: layout.startCell,
    allyMissesAfter: allyRolls.streak,
    bosses,
    rooms: layout.rooms.map((room) => ({
      ...room,
      level: roomLevels.get(room.cell) ?? settings.levels.boss,
      encounter: byCell.get(room.cell) ?? null,
      ally: allyRolls.rolled.get(room.cell) ?? null,
    })),
  };
}

export function roomOf(plan, cell) {
  return plan.rooms.find((room) => room.cell === cell);
}

export function enemyIdsOf(plan) {
  const roomEnemies = plan.rooms.flatMap((room) =>
    room.encounter ? encounterEnemyIds(room.encounter) : [],
  );
  return [...new Set(roomEnemies)];
}

export function allyIdsOf(plan) {
  return [...new Set(plan.rooms.map((room) => room.ally).filter((ally) => ally !== null))];
}
