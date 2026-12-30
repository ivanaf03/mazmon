import { balance } from '../src/content/balance.js';
import { waveEnemyIds } from '../src/core/dungeon/encounters.js';
import { reinforceAt } from '../src/core/dungeon/waves.js';
import { ROOM_CLASSES } from '../src/core/dungeon/layout.js';
import { generateFloorPlan } from '../src/core/dungeon/floorPlan.js';
import { pickOne } from '../src/core/random/pick.js';
import { createRandom } from '../src/core/random/rng.js';
import { formatSeed, parseSeed } from '../src/core/random/seed.js';
import {
  loadAttacks,
  loadBossPatterns,
  loadDungeonContent,
  loadTypeChart,
} from './dungeon/content.js';
import { shareExperience } from '../src/core/run/experience.js';
import { rollRestLight } from '../src/core/run/restLight.js';
import { createFightModel } from './simulation/fightModel.js';
import { fightRoom, healTeam, reviveTeam } from './simulation/fightRoom.js';

const DEFAULT_SEED = '1';
const STARTER_CHANNEL = 'starter';
const DECIMALS = 1;

const content = loadDungeonContent();
const model = createFightModel({
  attacks: loadAttacks(),
  typeChart: loadTypeChart(),
  patternSets: loadBossPatterns(),
});
const pokemonById = new Map(content.pokemon.map((pokemon) => [pokemon.id, pokemon]));

const SKIPPED_CLASSES = [
  ROOM_CLASSES.start,
  ROOM_CLASSES.horde,
  ROOM_CLASSES.altar,
  ROOM_CLASSES.secret,
  ROOM_CLASSES.nest,
];

function visitOrder(plan) {
  const rank = (room) => (room.roomClass === ROOM_CLASSES.boss ? Infinity : room.distance);
  return plan.rooms
    .filter((room) => !SKIPPED_CLASSES.includes(room.roomClass))
    .sort((first, second) => rank(first) - rank(second));
}

function bossesOf(floor, plan) {
  const { boss, finalBoss, levels } = content.floors[floor - 1];
  return plan.bosses.map((id) => {
    const tuning = id === finalBoss?.pokemonId ? finalBoss : boss;
    const isPair = plan.bosses.length > 1;
    return model.boss(pokemonById.get(id), { ...tuning, level: levels.boss, isPair });
  });
}

function foesOf(room, floor, plan) {
  if (room.roomClass === ROOM_CLASSES.boss) return bossesOf(floor, plan);
  if (!room.encounter) return [];
  const { level, guardian } = room.encounter;
  const creatureOf = (id) => model.creature(pokemonById.get(id), level);
  if (guardian) {
    const { count } = balance.dungeon.guardians.escorts;
    const escorts = guardian.escortIds.slice(0, count).map(creatureOf);
    return [model.guardian(pokemonById.get(guardian.pokemonId), level, escorts)];
  }
  return waveEnemyIds(room.encounter).map(creatureOf);
}

function healthOf({ health, maxHealth }) {
  return { current: health, max: maxHealth };
}

function memberOf({ pokemon, level, experience, ...rest }) {
  return { pokemonId: pokemon.id, level, experience: experience ?? 0, health: healthOf(rest) };
}

function grantExperience(team, leader, amount, plan) {
  const shared = shareExperience(
    { members: team.map(memberOf), leader: team.indexOf(leader) },
    amount,
    {
      floorLevel: plan.levels.first,
      cap: plan.levels.boss,
      rules: balance.experience,
      maxHealthOf: ({ pokemonId, level }) =>
        model.creature(pokemonById.get(pokemonId), level).maxHealth,
    },
  );
  shared.team.members.forEach(({ level, experience, health }, index) => {
    Object.assign(team[index], {
      level,
      experience,
      health: health.current,
      maxHealth: health.max,
    });
  });
}

function healAfter(team, room) {
  if (room.roomClass === ROOM_CLASSES.boss) healTeam(team, balance.boss.victory.healRatio);
}

function experienceFor(foe, { perBoss, perGuardian, perEnemyLevel }) {
  if (foe.isBoss) return perBoss;
  return foe.isGuardian ? perGuardian : perEnemyLevel * foe.level;
}

function aliveLimit({ level }) {
  const { enemies, reinforcements } = balance.dungeon.encounters;
  return Math.min(enemies.maxAlive, enemies.waveSize + reinforceAt(level, reinforcements));
}

function restAt(team, { cell }, { seed, floor }) {
  const { healRatio, revives } = rollRestLight({ seed, floor, cell }, balance.rest.lights);
  healTeam(team, healRatio);
  if (revives) reviveTeam(team, healRatio);
}

function visitRoom(team, room, context) {
  const { floor, plan, totals } = context;
  if (room.roomClass === ROOM_CLASSES.rest) restAt(team, room, plan);
  const fight = fightRoom(team, foesOf(room, floor, plan), {
    model,
    maxAlive: aliveLimit(room),
    onDefeat: (foe, leader) =>
      grantExperience(team, leader, experienceFor(foe, plan.experience), plan),
  });
  totals.seconds += fight.seconds + balance.simulation.walkSecondsPerRoom;
  totals.damage += fight.damage;
  totals.rooms += 1;
  if (!fight.survived) return false;
  healAfter(team, room);
  if (room.ally !== null && team.length < balance.team.maxSize) {
    team.push(model.creature(pokemonById.get(room.ally), room.level));
    totals.allies += 1;
  }
  return true;
}

function playFloor(team, { seed, floor, totals }) {
  const plan = generateFloorPlan({ seed, floor, ...content });
  totals.reached += 1;
  const survived = visitOrder(plan).every((room) => visitRoom(team, room, { floor, plan, totals }));
  if (!survived) totals.deaths += 1;
  totals.levels += Math.max(...team.map((member) => member.level));
  return survived;
}

function emptyTotals() {
  return { reached: 0, deaths: 0, rooms: 0, seconds: 0, damage: 0, allies: 0, levels: 0 };
}

function playRun(seed, floorTotals) {
  const roll = createRandom(seed).channel(STARTER_CHANNEL);
  const team = [model.creature(pokemonById.get(pickOne(balance.collection.starterIds, roll)), 1)];
  return floorTotals.every((totals, index) => playFloor(team, { seed, floor: index + 1, totals }));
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
      'top level': average(totals.levels, totals.reached),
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
const floorTotals = content.floors.map(emptyTotals);
let victories = 0;
for (let index = 0; index < runs; index += 1) {
  if (playRun((baseSeed + index) >>> 0, floorTotals)) victories += 1;
}
console.log(`${runs} runs from seed ${formatSeed(baseSeed)}\n`);
report(floorTotals, runs, victories);
