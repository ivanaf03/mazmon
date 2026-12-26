import { floorRandom } from '../random/rng.js';
import { createAllyRoller } from '../recruit/recruit.js';
import { encounterEnemyIds, generateEncounters } from './encounters.js';
import { pickBoss } from './finale.js';
import { ROOM_CLASSES, generateLayout } from './layout.js';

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

function bossesOf({ seed, floor, bosses, pokemonOf }, { finalBoss }) {
  const finalBossId = finalBoss?.pokemonId ?? null;
  const chosen = pickBoss({ seed, floor, bosses, pokemonOf, finalBossId });
  return finalBossId === null ? [chosen] : [chosen, finalBossId];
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
  const layout = generateLayout({ ...rules.layout, roomCount: level.rooms }, random.map);
  const cells = layout.rooms
    .filter((room) => room.roomClass === ROOM_CLASSES.combat)
    .map((room) => room.cell);
  const encounters = generateEncounters(
    {
      cells,
      pool,
      templates,
      rules: encounterRules(rules, level, floor),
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
  return {
    seed,
    floor,
    environment: level.environment,
    grid: layout.grid,
    startCell: layout.startCell,
    allyMissesAfter: allyRolls.streak,
    bosses: bossesOf(context, level),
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
  return [...new Set(roomEnemies)];
}

export function allyIdsOf(plan) {
  return [...new Set(plan.rooms.map((room) => room.ally).filter((ally) => ally !== null))];
}
