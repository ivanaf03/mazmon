import { pickOne, pickWeighted } from '../random/pick.js';
import { averageRating } from './rating.js';
import { pickRhythms } from './rhythm.js';
import { minimumLevelOf } from './stages.js';
import { mixRoles, splitIntoWaves } from './waves.js';

const EXCLUDED_RARITY = 'legendary';
const MISSING_SPRITES = 'missing';

export function maximumRatingAt(level, { rating }) {
  return rating.base + rating.perLevel * level;
}

export function isEnemyCandidate(pokemon, level, rules) {
  if (pokemon.rarity === EXCLUDED_RARITY || pokemon.spriteStatus === MISSING_SPRITES) return false;
  if (level < minimumLevelOf(pokemon, rules.stages)) return false;
  return averageRating(pokemon) <= maximumRatingAt(level, rules);
}

export function enemyCandidates(pool, level, rules) {
  return pool.filter((pokemon) => isEnemyCandidate(pokemon, level, rules));
}

function typesWithEnough(candidates, minimum) {
  const counts = new Map();
  for (const pokemon of candidates) {
    for (const type of pokemon.types) counts.set(type, (counts.get(type) ?? 0) + 1);
  }
  return [...counts]
    .filter(([, count]) => count >= minimum)
    .map(([type]) => type)
    .sort();
}

function createBag(roll) {
  let used = [];
  return (items) => {
    const unused = items.filter((item) => !used.includes(item));
    if (unused.length === 0) used = [];
    const item = pickOne(unused.length > 0 ? unused : items, roll);
    used = [...used, item];
    return item;
  };
}

function enemyCount(level, rhythm, { enemies, rhythms }) {
  const wanted = (enemies.base + enemies.perLevel * level) * rhythms[rhythm].scale;
  return Math.min(enemies.maximum, Math.max(enemies.minimum, Math.round(wanted)));
}

function buildWaves(candidates, context, roll) {
  const { rules, level, rhythm, roleOf, guests } = context;
  const count = enemyCount(level, rhythm, rules);
  const strength = (pokemon) => averageRating(pokemon) ** rules.weightPower;
  const picked = Array.from({ length: count }, () => pickWeighted(candidates, strength, roll));
  const waveCount = Math.ceil(count / rules.enemies.maxAlive);
  const needsMix = level >= rules.mixRolesFromLevel;
  const enemies = needsMix ? mixRoles(picked, { candidates, guests, roleOf, waveCount }) : picked;
  return splitIntoWaves(enemies, { roleOf, waveCount }).map((wave) =>
    wave.map((pokemon) => pokemon.id),
  );
}

export function generateEncounters(context, roll) {
  const { cells, levelOf, pool, templates, rules, roleOf, neighborsOf } = context;
  const nextType = createBag(roll);
  const nextTemplate = createBag(roll);
  const rhythms = pickRhythms(cells, { rules, neighborsOf }, roll);
  return cells.map((cell) => {
    const level = levelOf(cell);
    const guests = enemyCandidates(pool, level, rules);
    const types = typesWithEnough(guests, rules.minimumPerType);
    const type = types.length > 0 ? nextType(types) : null;
    const template = nextTemplate(templates);
    const candidates = type ? guests.filter((pokemon) => pokemon.types.includes(type)) : guests;
    const rhythm = rhythms.get(cell);
    const waves = buildWaves(candidates, { rules, level, rhythm, roleOf, guests }, roll);
    return { cell, template: template.id, type, rhythm, level, waves };
  });
}

export function encounterEnemyIds(encounter) {
  return encounter.waves.flat();
}
