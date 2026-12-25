import { generateFloorPlan } from '../src/core/dungeon/floorPlan.js';
import { formatSeed, parseSeed } from '../src/core/random/seed.js';
import { loadDungeonContent } from './dungeon/content.js';

const DEFAULT_SEED = '1';
const DEFAULT_FLOOR = 1;
const EMPTY_CELL = '.';
const CELL_MARKS = { start: 'S', combat: 'C', rest: 'R', boss: 'B' };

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
  const { type, template, enemies } = room.encounter;
  const names = enemies.map((id) => namesById.get(id)).join(', ');
  const ally = room.ally === null ? '' : ` · ally ${namesById.get(room.ally)}`;
  return `${position} ${type ?? 'mixed'} · ${template} · ${names}${ally}`;
}

const content = loadDungeonContent();
const seed = parseSeed(process.argv[2] ?? DEFAULT_SEED);
const floor = Number(process.argv[3] ?? DEFAULT_FLOOR);
if (seed === null || !content.levels[floor - 1]) {
  console.error('Usage: npm run print-floor -- <seed in base 36> <floor>');
  process.exit(1);
}
const { bosses, ...planContent } = content;
const bossIds = bosses.filter((boss) => boss.floors.includes(floor)).map((boss) => boss.pokemonId);
const plan = generateFloorPlan({ seed, floor, ...planContent, bossIds });
const namesById = new Map(content.pool.map((pokemon) => [pokemon.id, pokemon.name]));
console.log(`Seed ${formatSeed(seed)} · floor ${floor} · boss ${namesById.get(plan.boss)}\n`);
console.log(drawGrid(plan));
console.log('');
plan.rooms.forEach((room) => console.log(describeRoom(room, namesById)));
