import { waveEnemyIds } from '../src/core/dungeon/encounters.js';
import { generateFloorPlan } from '../src/core/dungeon/floorPlan.js';
import { formatSeed, parseSeed } from '../src/core/random/seed.js';
import { loadDungeonContent } from './dungeon/content.js';

const DEFAULT_SEED = '1';
const DEFAULT_FLOOR = 1;
const EMPTY_CELL = '.';
const CELL_MARKS = {
  start: 'S',
  combat: 'C',
  rest: 'R',
  boss: 'B',
  guardian: 'G',
  stone: 'P',
  ally: 'A',
  treasure: 'T',
  trade: 'K',
  horde: 'H',
  altar: 'L',
  secret: '?',
  dojo: 'D',
  lookout: 'X',
  legend: 'O',
  garden: 'J',
  champion: 'W',
  nest: 'N',
};

function drawGrid(plan) {
  const marks = new Map(plan.rooms.map((room) => [room.cell, CELL_MARKS[room.roomClass]]));
  const { width, height } = plan.grid;
  return Array.from({ length: height }, (_, y) =>
    Array.from({ length: width }, (_, x) => marks.get(y * width + x) ?? EMPTY_CELL).join(' '),
  ).join('\n');
}

function describeRoom(room, namesById) {
  const position = `${CELL_MARKS[room.roomClass]} (${room.x},${room.y}) d${room.distance} Lv ${room.level}`;
  const ally = room.ally === null ? '' : ` (${namesById.get(room.ally)})`;
  const rewards = ` · gives ${room.rewards.join(', ') || 'nothing'}${ally}`;
  if (!room.encounter) return `${position} ${room.roomClass}${rewards}`;
  const { environment, template, rhythm, waves, guardian } = room.encounter;
  const namesOf = (ids) => ids.map((id) => namesById.get(id)).join(', ');
  const place = `${position} ${environment} · ${template}`;
  if (guardian) {
    const escorts = namesOf(guardian.escortIds);
    return `${place} · guardian ${namesById.get(guardian.pokemonId)} with ${escorts}${rewards}`;
  }
  const count = waveEnemyIds(room.encounter).length;
  return `${place} · ${rhythm ?? room.roomClass} · ${count}: ${waves.map(namesOf).join(' | ')}${rewards}`;
}

function finaleOf(plan, namesById) {
  return `bosses ${plan.bosses.map((id) => namesById.get(id)).join(', ')}`;
}

const content = loadDungeonContent();
const seed = parseSeed(process.argv[2] ?? DEFAULT_SEED);
const floor = Number(process.argv[3] ?? DEFAULT_FLOOR);
if (seed === null || !content.floors[floor - 1]) {
  console.error('Usage: npm run print-floor -- <seed in base 36> <floor>');
  process.exit(1);
}
const plan = generateFloorPlan({ seed, floor, ...content });
const namesById = new Map(content.pokemon.map((pokemon) => [pokemon.id, pokemon.name]));
console.log(`Seed ${formatSeed(seed)} · floor ${floor} · ${finaleOf(plan, namesById)}\n`);
console.log(drawGrid(plan));
console.log('');
plan.rooms.forEach((room) => console.log(describeRoom(room, namesById)));
