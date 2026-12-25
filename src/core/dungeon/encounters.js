import { pickOne, pickWeighted } from '../random/pick.js';

const EXCLUDED_RARITY = 'legendary';
const MISSING_SPRITES = 'missing';

export function averageRating(pokemon) {
  const ratings = Object.values(pokemon.stats);
  return ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length;
}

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

function fillRoom(candidates, limits, roll) {
  const enemies = [];
  let spent = 0;
  while (enemies.length < limits.spawnCount) {
    const fitting = candidates.filter((pokemon) => spent + averageRating(pokemon) <= limits.budget);
    if (fitting.length === 0) break;
    const chosen = pickWeighted(
      fitting,
      (pokemon) => averageRating(pokemon) ** limits.weightPower,
      roll,
    );
    enemies.push(chosen.id);
    spent += averageRating(chosen);
  }
  return enemies;
}

export function generateEncounters({ cells, pool, templates, rules }, roll) {
  const candidates = pool.filter((pokemon) => isEnemyCandidate(pokemon, rules.enemyCap));
  const types = typesWithEnough(candidates, rules.minimumPerType);
  const nextType = createBag(types, roll);
  const nextTemplate = createBag(templates, roll);
  return cells.map((cell) => {
    const type = types.length > 0 ? nextType() : null;
    const template = nextTemplate();
    const roomCandidates = type
      ? candidates.filter((pokemon) => pokemon.types.includes(type))
      : candidates;
    const limits = {
      budget: rules.budget,
      spawnCount: template.spawnCount,
      weightPower: rules.weightPower,
    };
    return { cell, template: template.id, type, enemies: fillRoom(roomCandidates, limits, roll) };
  });
}
