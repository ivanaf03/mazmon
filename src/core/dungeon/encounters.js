import { pickOne, pickWeighted } from '../random/pick.js';
import { averageRating } from './rating.js';
import { pickRhythms } from './rhythm.js';
import { mixRoles, splitIntoWaves } from './waves.js';

const EXCLUDED_RARITY = 'legendary';
const MISSING_SPRITES = 'missing';

export function isEnemyCandidate(pokemon, enemyCap) {
  if (pokemon.rarity === EXCLUDED_RARITY || pokemon.spriteStatus === MISSING_SPRITES) return false;
  return enemyCap === null || averageRating(pokemon) <= enemyCap;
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

function createBag(items, roll) {
  let remaining = [];
  return () => {
    if (remaining.length === 0) remaining = [...items];
    const item = pickOne(remaining, roll);
    remaining = remaining.filter((other) => other !== item);
    return item;
  };
}

function cheapestOf(candidates) {
  return candidates.reduce((cheapest, pokemon) =>
    averageRating(pokemon) < averageRating(cheapest) ? pokemon : cheapest,
  );
}

function fillRoom(candidates, limits, roll) {
  const enemies = [];
  let spent = 0;
  while (enemies.length < limits.maximum) {
    const fitting = candidates.filter((pokemon) => spent + averageRating(pokemon) <= limits.budget);
    if (fitting.length === 0) break;
    const chosen = pickWeighted(
      fitting,
      (pokemon) => averageRating(pokemon) ** limits.weightPower,
      roll,
    );
    enemies.push(chosen);
    spent += averageRating(chosen);
  }
  while (enemies.length < limits.minimum) {
    const cheapest = cheapestOf(candidates);
    enemies.push(cheapest);
    spent += averageRating(cheapest);
  }
  return enemies;
}

function spentOn(enemies) {
  return enemies.reduce((sum, pokemon) => sum + averageRating(pokemon), 0);
}

function reinforce(waves, leftover, { maxHealthMultiplier }) {
  if (leftover <= 0) return waves;
  const strongest = waves[0].reduce((best, entry) =>
    averageRating(entry.pokemon) > averageRating(best.pokemon) ? entry : best,
  );
  const multiplier = Math.min(maxHealthMultiplier, 1 + leftover / averageRating(strongest.pokemon));
  return waves.map((wave) =>
    wave.map((entry) => (entry === strongest ? { ...entry, healthMultiplier: multiplier } : entry)),
  );
}

function toSaved(waves) {
  return waves.map((wave) =>
    wave.map(({ pokemon, healthMultiplier }) => ({ pokemonId: pokemon.id, healthMultiplier })),
  );
}

function buildRoom(candidates, context, roll) {
  const { rules, rhythm, roleOf, guests } = context;
  const budget = rules.budget * rules.rhythms[rhythm].scale;
  const limits = { ...rules.enemies, budget, weightPower: rules.weightPower };
  const filled = fillRoom(candidates, limits, roll);
  const waveCount = Math.ceil(filled.length / rules.enemies.maxAlive);
  const needsMix = rules.floor >= rules.mixRolesFromFloor;
  const enemies = needsMix ? mixRoles(filled, { candidates, guests, roleOf, waveCount }) : filled;
  const waves = splitIntoWaves(enemies, { roleOf, waveCount }).map((wave) =>
    wave.map((pokemon) => ({ pokemon, healthMultiplier: 1 })),
  );
  return toSaved(reinforce(waves, budget - spentOn(enemies), rules.reinforcement));
}

export function enemyCandidates(pool, rules) {
  return pool.filter((pokemon) => isEnemyCandidate(pokemon, rules.enemyCap));
}

export function generateEncounters({ cells, pool, templates, rules, roleOf, neighborsOf }, roll) {
  const candidates = enemyCandidates(pool, rules);
  const types = typesWithEnough(candidates, rules.minimumPerType);
  const nextType = createBag(types, roll);
  const nextTemplate = createBag(templates, roll);
  const rhythms = pickRhythms(cells, { rules, neighborsOf }, roll);
  return cells.map((cell) => {
    const type = types.length > 0 ? nextType() : null;
    const template = nextTemplate();
    const roomCandidates = type
      ? candidates.filter((pokemon) => pokemon.types.includes(type))
      : candidates;
    const rhythm = rhythms.get(cell);
    const waves = buildRoom(roomCandidates, { rules, rhythm, roleOf, guests: candidates }, roll);
    return { cell, template: template.id, type, rhythm, waves };
  });
}

export function encounterEnemyIds(encounter) {
  return encounter.waves.flat().map((entry) => entry.pokemonId);
}
