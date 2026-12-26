import { balance } from '../src/content/balance.js';
import { statsAt } from '../src/core/combat/stats.js';
import { floorExperience, levelCost } from '../src/core/run/experience.js';
import { attackDps, damagePerUse } from './dungeon/attackDps.js';
import { loadAttacks, loadDungeonContent } from './dungeon/content.js';

const LEVELS = [1, 10, 25, 50, 75, 100];
const SAMPLE = {
  average: { types: ['normal'], stats: { attack: 50, health: 50, defense: 50, speed: 50 } },
};
const DECIMALS = 1;

const { formulas, simulation, experience, boss } = balance;
const content = loadDungeonContent();
const attackByType = new Map(loadAttacks().map((attack) => [attack.type, attack]));

function round(value) {
  return Number(value.toFixed(DECIMALS));
}

function creatureRow(pokemon, level) {
  const attack = attackByType.get(pokemon.types[0]);
  const attacker = { attack: pokemon.stats.attack, level };
  const stats = statsAt(pokemon, level, formulas);
  const hit = damagePerUse(attack, attacker);
  const dps = attackDps(attack, attacker);
  return {
    level,
    health: stats.health,
    speed: stats.speed,
    'damage per use': round(hit),
    'uses to defeat itself': Math.ceil(stats.health / hit),
    'seconds, all hits': round(stats.health / dps),
    'seconds, real aim': round(stats.health / dps / simulation.aimEfficiency),
    'cost of next level': levelCost(level, experience),
  };
}

function floorRow({ id, levels, boss: tuning, finalBoss }, index) {
  const startLevel = content.floors[index - 1]?.levels.boss ?? 1;
  const total = floorExperience({ startLevel, bossLevel: levels.boss }, experience);
  return {
    floor: id,
    levels: `${levels.first}-${levels.last}`,
    boss: levels.boss,
    bosses: tuning.count,
    'boss health': [tuning, finalBoss]
      .filter(Boolean)
      .map((one) => `x${one.healthMultiplier}`)
      .join(' + '),
    'boss waits (s)': round((boss.phases.first.waitMs * tuning.waitMultiplier) / 1000),
    'room experience': Math.round(total.rooms),
    'boss experience': Math.round(total.bosses),
  };
}

const chosen = process.argv.slice(2).map((id) => content.pokemonOf(Number(id)));
const samples =
  chosen.length > 0 ? chosen : [SAMPLE.average, content.pokemonOf(balance.player.pokemonId)];
for (const pokemon of samples) {
  console.log(`${pokemon.name ?? 'Average creature (50/50/50/50)'}, own and enemy alike`);
  console.table(LEVELS.map((level) => creatureRow(pokemon, level)));
}
console.table(content.floors.map(floorRow));
