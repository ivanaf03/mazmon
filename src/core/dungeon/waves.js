import { averageRating } from './rating.js';

export function reinforceAt(level, { early, late, lateFromLevel }) {
  return level >= lateFromLevel ? late : early;
}

function countRoles(enemies, roleOf) {
  const counts = new Map();
  enemies.forEach((pokemon) => {
    const role = roleOf(pokemon);
    counts.set(role, (counts.get(role) ?? 0) + 1);
  });
  return counts;
}

function majorityOf(counts) {
  return [...counts].reduce((best, entry) => (entry[1] > best[1] ? entry : best))[0];
}

function isMixed(counts, waveCount) {
  if (counts.size < 2) return false;
  const total = [...counts.values()].reduce((sum, count) => sum + count, 0);
  return total - counts.get(majorityOf(counts)) >= waveCount;
}

function closestInRating(candidates, target) {
  const rating = averageRating(target);
  return candidates.reduce((best, pokemon) =>
    Math.abs(averageRating(pokemon) - rating) < Math.abs(averageRating(best) - rating)
      ? pokemon
      : best,
  );
}

function findSwap(enemies, majority, { candidates, quotas, roleOf }) {
  const others = candidates.filter((pokemon) => roleOf(pokemon) !== majority);
  const replaceable = enemies
    .map((pokemon, index) => ({ pokemon, index }))
    .filter(({ pokemon }) => roleOf(pokemon) === majority)
    .reverse();
  for (const { pokemon, index } of replaceable) {
    const kin = others.filter((other) => other.types.includes(quotas[index]));
    if (kin.length > 0) return { index, pokemon: closestInRating(kin, pokemon) };
  }
  return null;
}

export function mixRoles(enemies, { candidates, quotas, roleOf, waveCount }) {
  let mixed = [...enemies];
  for (let attempt = 0; attempt < enemies.length; attempt += 1) {
    const counts = countRoles(mixed, roleOf);
    if (isMixed(counts, waveCount)) return mixed;
    const swap = findSwap(mixed, majorityOf(counts), { candidates, quotas, roleOf });
    if (!swap) return mixed;
    mixed = mixed.with(swap.index, swap.pokemon);
  }
  return mixed;
}

export function splitIntoWaves(enemies, { roleOf, waveCount }) {
  const counts = countRoles(enemies, roleOf);
  const order = (pokemon) => -counts.get(roleOf(pokemon));
  const sorted = [...enemies].sort(
    (first, second) => order(first) - order(second) || roleOf(first).localeCompare(roleOf(second)),
  );
  const waves = Array.from({ length: waveCount }, () => []);
  sorted.forEach((pokemon, index) => waves[index % waveCount].push(pokemon));
  return waves;
}
