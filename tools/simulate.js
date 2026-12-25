import { balance } from '../src/content/balance.js';
import { encounterEnemyIds } from '../src/core/dungeon/encounters.js';
import { ROOM_CLASSES } from '../src/core/dungeon/layout.js';
import { generateFloorPlan } from '../src/core/dungeon/floorPlan.js';
import { pickOne } from '../src/core/random/pick.js';
import { createRandom } from '../src/core/random/rng.js';
import { formatSeed, parseSeed } from '../src/core/random/seed.js';
import { loadAttacks, loadDungeonContent, loadTypeChart } from './dungeon/content.js';
import { createFightModel, fightRoom, healTeam } from './simulation/fightModel.js';

const DEFAULT_SEED = '1';
const STARTER_CHANNEL = 'starter';
const DECIMALS = 1;

const content = loadDungeonContent();
const model = createFightModel({ attacks: loadAttacks(), typeChart: loadTypeChart() });
const pokemonById = new Map(content.pool.map((pokemon) => [pokemon.id, pokemon]));
const FINALES = new Set([ROOM_CLASSES.boss, ROOM_CLASSES.guardian]);

function visitOrder(plan) {
  const rank = (room) => (FINALES.has(room.roomClass) ? Infinity : room.distance);
  return plan.rooms
    .filter((room) => room.roomClass !== ROOM_CLASSES.start)
    .sort((first, second) => rank(first) - rank(second));
}

function foesOf(room, floor, plan) {
  const level = content.levels[floor - 1];
  const enemy = (id) => model.enemy(pokemonById.get(id), level.damageCap);
  if (room.roomClass === ROOM_CLASSES.boss) {
    return [model.boss(pokemonById.get(plan.boss), level.boss.healthMultiplier)];
  }
  if (room.roomClass === ROOM_CLASSES.guardian) {
    const { pokemonId, helpers } = plan.guardian;
    return [model.guardian(pokemonById.get(pokemonId), level.damageCap), ...helpers.map(enemy)];
  }
  return room.encounter ? encounterEnemyIds(room.encounter).map(enemy) : [];
}

function healAfter(team, room) {
  if (room.roomClass === ROOM_CLASSES.boss) healTeam(team, balance.boss.victory.healRatio, model);
  if (room.roomClass === ROOM_CLASSES.guardian) healTeam(team, balance.guardian.healRatio, model);
}

function visitRoom(team, room, context) {
  const { floor, plan, totals } = context;
  if (room.roomClass === ROOM_CLASSES.rest) healTeam(team, balance.dungeon.restHealRatio, model);
  const fight = fightRoom(team, foesOf(room, floor, plan), model);
  totals.seconds += fight.seconds + balance.simulation.walkSecondsPerRoom;
  totals.damage += fight.damage;
  totals.rooms += 1;
  if (!fight.survived) return false;
  healAfter(team, room);
  if (room.ally !== null && team.length < balance.team.maxSize) {
    team.push(model.member(pokemonById.get(room.ally)));
    totals.allies += 1;
  }
  return true;
}

function playFloor(team, { seed, floor, totals, luck }) {
  const plan = generateFloorPlan({ seed, floor, ...content, allyMisses: luck.misses });
  luck.misses = plan.allyMissesAfter;
  totals.reached += 1;
  const survived = visitOrder(plan).every((room) => visitRoom(team, room, { floor, plan, totals }));
  if (!survived) totals.deaths += 1;
  return survived;
}

function emptyTotals() {
  return { reached: 0, deaths: 0, rooms: 0, seconds: 0, damage: 0, allies: 0 };
}

function playRun(seed, floorTotals) {
  const roll = createRandom(seed).channel(STARTER_CHANNEL);
  const team = [model.member(pokemonById.get(pickOne(balance.collection.starterIds, roll)))];
  const luck = { misses: 0 };
  return floorTotals.every((totals, index) =>
    playFloor(team, { seed, floor: index + 1, totals, luck }),
  );
}

function report(floorTotals, runs, victories) {
  const average = (value, count) => Number((count > 0 ? value / count : 0).toFixed(DECIMALS));
  console.table(
    floorTotals.map((totals, index) => ({
      floor: index + 1,
      reached: totals.reached,
      deaths: totals.deaths,
      'seconds per room': average(totals.seconds, totals.rooms),
      'damage taken': average(totals.damage, totals.reached),
      allies: average(totals.allies, totals.reached),
    })),
  );
  console.log(`Victories: ${victories} of ${runs}`);
  console.log('Damage taken and allies are averages per run that reached the floor.');
}

const runs = Number(process.argv[2] ?? balance.simulation.runs);
const baseSeed = parseSeed(process.argv[3] ?? DEFAULT_SEED);
if (!Number.isInteger(runs) || runs < 1 || baseSeed === null) {
  console.error('Usage: npm run simulate -- <runs> <base seed in base 36>');
  process.exit(1);
}
const floorTotals = content.levels.map(emptyTotals);
let victories = 0;
for (let index = 0; index < runs; index += 1) {
  if (playRun((baseSeed + index) >>> 0, floorTotals)) victories += 1;
}
console.log(`${runs} runs from seed ${formatSeed(baseSeed)}\n`);
report(floorTotals, runs, victories);
