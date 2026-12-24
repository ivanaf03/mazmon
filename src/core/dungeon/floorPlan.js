import { floorRandom } from '../random/rng.js';
import { generateEncounters } from './encounters.js';
import { ROOM_CLASSES, generateLayout } from './layout.js';

export function generateFloorPlan({ seed, floor, levels, rules, pool, templates }) {
  const level = levels[floor - 1];
  const random = floorRandom(seed, floor);
  const layout = generateLayout({ ...rules.layout, roomCount: level.rooms }, random.map);
  const cells = layout.rooms.filter((room) => room.roomClass === ROOM_CLASSES.combat).map((room) => room.cell);
  const encounterRules = { ...rules.encounters, enemyCap: level.enemyCap, budget: level.budget };
  const encounters = generateEncounters({ cells, pool, templates, rules: encounterRules }, random.encounters);
  const byCell = new Map(encounters.map((encounter) => [encounter.cell, encounter]));
  return {
    seed,
    floor,
    environment: level.environment,
    grid: layout.grid,
    startCell: layout.startCell,
    rooms: layout.rooms.map((room) => ({ ...room, encounter: byCell.get(room.cell) ?? null })),
  };
}

export function roomOf(plan, cell) {
  return plan.rooms.find((room) => room.cell === cell);
}

export function enemyIdsOf(plan) {
  return [...new Set(plan.rooms.flatMap((room) => room.encounter?.enemies ?? []))];
}
