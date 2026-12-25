import { encounterEnemyIds } from '../src/core/dungeon/encounters.js';
import { generateFloorPlan } from '../src/core/dungeon/floorPlan.js';
import { formatSeed, parseSeed } from '../src/core/random/seed.js';
import { loadDungeonContent } from './dungeon/content.js';

const DEFAULT_SEED = '1';
const DEFAULT_FLOOR = 1;
const EMPTY_CELL = '.';
const CELL_MARKS = { start: 'S', combat: 'C', rest: 'R', guardian: 'G', boss: 'B' };

function drawGrid(plan) {
  const marks = new Map(plan.rooms.map((room) => [room.cell, CELL_MARKS[room.roomClass]]));
  const { width, height } = plan.grid;
  return Array.from({ length: height }, (_, y) =>
    Array.from({ length: width }, (_, x) => marks.get(y * width + x) ?? EMPTY_CELL).join(' '),
  ).join('\n');
}

function describeRoom(room, namesById) {
  const position = `${CELL_MARKS[room.roomClass]} (${room.x},${room.y}) d${room.distance}`;
  if (!room.encounter) return `${position} ${room.roomClass}`;
  const { type, template, rhythm, waves } = room.encounter;
  const names = waves
    .map((wave) => wave.map((entry) => namesById.get(entry.pokemonId)).join(', '))
    .join(' | ');
  const ally = room.ally === null ? '' : ` · ally ${namesById.get(room.ally)}`;
  const count = encounterEnemyIds(room.encounter).length;
  return `${position} ${type ?? 'mixed'} · ${template} · ${rhythm} · ${count}: ${names}${ally}`;
}

function finaleOf(plan, namesById) {
  if (plan.boss !== null) return `boss ${namesById.get(plan.boss)}`;
  const helpers = plan.guardian.helpers.map((id) => namesById.get(id)).join(', ');
  return `guardian ${namesById.get(plan.guardian.pokemonId)} with ${helpers}`;
}

const content = loadDungeonContent();
const seed = parseSeed(process.argv[2] ?? DEFAULT_SEED);
const floor = Number(process.argv[3] ?? DEFAULT_FLOOR);
if (seed === null || !content.levels[floor - 1]) {
  console.error('Usage: npm run print-floor -- <seed in base 36> <floor>');
  process.exit(1);
}
const plan = generateFloorPlan({ seed, floor, ...content, allyMisses: 0 });
const namesById = new Map(content.pool.map((pokemon) => [pokemon.id, pokemon.name]));
console.log(`Seed ${formatSeed(seed)} · floor ${floor} · ${finaleOf(plan, namesById)}\n`);
console.log(drawGrid(plan));
console.log('');
plan.rooms.forEach((room) => console.log(describeRoom(room, namesById)));
