import { floorRandom } from '../random/rng.js';
import { createAllyRoller } from '../recruit/recruit.js';
import { encounterEnemyIds, enemyCandidates, generateEncounters } from './encounters.js';
import { pickBoss, pickGuardian } from './finale.js';
import { ROOM_CLASSES, generateLayout } from './layout.js';

function rollAllies({ combatCells, finale }, { pool, allies, misses }, roll) {
  const roller = createAllyRoller(pool, allies);
  const rolled = new Map();
  let streak = misses;
  for (const cell of combatCells) {
    const chance = Math.min(1, allies.chance + streak * allies.chanceStep);
    const ally = roller.rollAlly(roll, chance);
    rolled.set(cell, ally);
    streak = ally === null ? streak + 1 : 0;
  }
  if (finale.roomClass === ROOM_CLASSES.boss)
    rolled.set(finale.cell, roller.rollGuaranteedAlly(roll));
  return { rolled, streak };
}

function neighborLookup(rooms) {
  const doorsByCell = new Map(rooms.map((room) => [room.cell, Object.values(room.doors)]));
  return (cell) => doorsByCell.get(cell) ?? [];
}

function finaleOf({ seed, floor, level, bosses, pokemonOf, rules }, candidates, roll) {
  if (level.finale === ROOM_CLASSES.boss) {
    return { boss: pickBoss({ seed, floor, bosses, pokemonOf }), guardian: null };
  }
  return { boss: null, guardian: pickGuardian(candidates, rules.guardian, roll) };
}

function encounterRules(rules, level, floor) {
  return {
    ...rules.encounters,
    floor,
    enemyCap: level.enemyCap,
    budget: level.budget,
  };
}

export function generateFloorPlan(context) {
  const { seed, floor, levels, rules, pool, templates, allies, allyMisses, roleOf } = context;
  const level = levels[floor - 1];
  const random = floorRandom(seed, floor);
  const layout = generateLayout(
    { ...rules.layout, roomCount: level.rooms, finaleClass: level.finale },
    random.map,
  );
  const cells = layout.rooms
    .filter((room) => room.roomClass === ROOM_CLASSES.combat)
    .map((room) => room.cell);
  const encounterSettings = encounterRules(rules, level, floor);
  const encounters = generateEncounters(
    {
      cells,
      pool,
      templates,
      rules: encounterSettings,
      roleOf,
      neighborsOf: neighborLookup(layout.rooms),
    },
    random.encounters,
  );
  const byCell = new Map(encounters.map((encounter) => [encounter.cell, encounter]));
  const finaleRoom = layout.rooms.find((room) => room.cell === layout.finaleCell);
  const allyRolls = rollAllies(
    { combatCells: cells, finale: finaleRoom },
    { pool, allies, misses: allyMisses },
    random.allies,
  );
  const finale = finaleOf(
    { ...context, level },
    enemyCandidates(pool, encounterSettings),
    random.boss,
  );
  return {
    seed,
    floor,
    environment: level.environment,
    finale: level.finale,
    grid: layout.grid,
    startCell: layout.startCell,
    allyMissesAfter: allyRolls.streak,
    ...finale,
    rooms: layout.rooms.map((room) => ({
      ...room,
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
  const guardianIds = plan.guardian ? [plan.guardian.pokemonId, ...plan.guardian.helpers] : [];
  return [...new Set([...roomEnemies, ...guardianIds])];
}

export function bossIdOf(plan) {
  return plan.boss;
}

export function allyIdsOf(plan) {
  return [...new Set(plan.rooms.map((room) => room.ally).filter((ally) => ally !== null))];
}
