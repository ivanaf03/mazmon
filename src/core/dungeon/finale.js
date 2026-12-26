import { shuffle } from '../random/pick.js';
import { createRandom } from '../random/rng.js';

const BOSS_CHANNEL = 'bosses';

function statSumOf(pokemon) {
  return Object.values(pokemon.base).reduce((sum, value) => sum + value, 0);
}

export function pickBoss({ seed, floor, bosses, pokemonOf, finalBossId = null }) {
  const pool = bosses
    .filter((boss) => boss.floors.includes(floor) && boss.pokemonId !== finalBossId)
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
