import { pickWeighted, shuffle } from '../random/pick.js';
import { createRandom } from '../random/rng.js';
import { averageRating } from './rating.js';

const BOSS_CHANNEL = 'bosses';

function statSumOf(pokemon) {
  return Object.values(pokemon.base).reduce((sum, value) => sum + value, 0);
}

export function pickBoss({ seed, floor, bosses, pokemonOf }) {
  const pool = bosses
    .filter((boss) => boss.floors.includes(floor))
    .sort((first, second) => first.pokemonId - second.pokemonId);
  const sharing = [...new Set(pool.flatMap((boss) => boss.floors))].sort((a, b) => a - b);
  const roll = createRandom(seed).channel(`${BOSS_CHANNEL}/${sharing.join('-')}`);
  const order = shuffle(pool, roll)
    .slice(0, sharing.length)
    .sort(
      (first, second) =>
        statSumOf(pokemonOf(first.pokemonId)) - statSumOf(pokemonOf(second.pokemonId)),
    );
  return order[sharing.indexOf(floor)].pokemonId;
}

function strongest(candidates, share) {
  const sorted = [...candidates].sort(
    (first, second) => averageRating(second) - averageRating(first),
  );
  return sorted.slice(0, Math.max(1, Math.ceil(sorted.length * share)));
}

export function pickGuardian(candidates, rules, roll) {
  const guardian = pickWeighted(strongest(candidates, rules.topShare), () => 1, roll);
  const kin = candidates.filter(
    (pokemon) =>
      pokemon !== guardian && pokemon.types.some((type) => guardian.types.includes(type)),
  );
  const helperPool = kin.length > 0 ? kin : candidates;
  const helpers = Array.from(
    { length: rules.helpers },
    () => pickWeighted(helperPool, () => 1, roll).id,
  );
  return { pokemonId: guardian.id, type: guardian.types[0], helpers };
}
