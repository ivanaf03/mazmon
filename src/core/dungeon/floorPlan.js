import { floorRandom } from '../random/rng.js';
import { createAllyRoller } from '../recruit/recruit.js';
import { generateEncounters } from './encounters.js';
import { ROOM_CLASSES, generateLayout } from './layout.js';

function rollAllies(cells, { pool, allies }, roll) {
  const roller = createAllyRoller(pool, allies);
  return new Map(cells.map((cell) => [cell, roller.rollAlly(roll)]));
}

export function generateFloorPlan({ seed, floor, levels, rules, pool, templates, allies }) {
  const level = levels[floor - 1];
  const random = floorRandom(seed, floor);
  const layout = generateLayout({ ...rules.layout, roomCount: level.rooms }, random.map);
  const cells = layout.rooms.filter((room) => room.roomClass === ROOM_CLASSES.combat).map((room) => room.cell);
  const encounterRules = { ...rules.encounters, enemyCap: level.enemyCap, budget: level.budget };
  const encounters = generateEncounters({ cells, pool, templates, rules: encounterRules }, random.encounters);
  const byCell = new Map(encounters.map((encounter) => [encounter.cell, encounter]));
  const alliesByCell = rollAllies(cells, { pool, allies }, random.allies);
  return {
    seed,
    floor,
    environment: level.environment,
    grid: layout.grid,
    startCell: layout.startCell,
    rooms: layout.rooms.map((room) => ({
      ...room,
      encounter: byCell.get(room.cell) ?? null,
      ally: alliesByCell.get(room.cell) ?? null,
    })),
  };
}

export function roomOf(plan, cell) {
  return plan.rooms.find((room) => room.cell === cell);
}

export function enemyIdsOf(plan) {
  return [...new Set(plan.rooms.flatMap((room) => room.encounter?.enemies ?? []))];
}

export function allyIdsOf(plan) {
  return [...new Set(plan.rooms.map((room) => room.ally).filter((ally) => ally !== null))];
}
