import { pickOne, shuffle } from '../random/pick.js';
import { createRandom } from '../random/rng.js';

const BOSS_CHANNEL = 'bosses';

function statSumOf(pokemon) {
  return Object.values(pokemon.base).reduce((sum, value) => sum + value, 0);
}

function sharesType(first, second) {
  return first.types.some((type) => second.types.includes(type));
}

function finalOf(floor, pokemonOf) {
  return floor.finalBoss ? [pokemonOf(floor.finalBoss.pokemonId)] : [];
}

function pickExclusives({ floors, bosses, pokemonOf }, roll) {
  return new Map(
    floors.map((floor) => {
      const finals = finalOf(floor, pokemonOf);
      const pool = bosses
        .filter((boss) => boss.floors.length === 1 && boss.floors[0] === floor.id)
        .map((boss) => pokemonOf(boss.pokemonId))
        .filter((pokemon) => !finals.some((final) => sharesType(pokemon, final)));
      return [floor.id, pool.length > 0 ? [pickOne(pool, roll)] : []];
    }),
  );
}

function takeDistinct(pools, team) {
  for (const pool of pools) {
    const index = pool.findIndex((pokemon) => !team.some((member) => sharesType(pokemon, member)));
    if (index >= 0) return pool.splice(index, 1);
  }
  throw new Error('No boss with different types left');
}

export function draftBosses({ seed, floors, bosses, pokemonOf }) {
  const roll = createRandom(seed).channel(BOSS_CHANNEL);
  const ordered = [...bosses].sort((first, second) => first.pokemonId - second.pokemonId);
  const exclusives = pickExclusives({ floors, bosses: ordered, pokemonOf }, roll);
  const seatsOf = (floor) =>
    floor.boss.count - exclusives.get(floor.id).length - finalOf(floor, pokemonOf).length;
  const seats = floors.reduce((sum, floor) => sum + seatsOf(floor), 0);
  const shared = shuffle(
    ordered.filter((boss) => boss.floors.length > 1).map((boss) => pokemonOf(boss.pokemonId)),
    roll,
  );
  const drafted = shared
    .slice(0, seats)
    .sort((first, second) => statSumOf(first) - statSumOf(second));
  const reserve = shared.slice(seats);
  return floors.map((floor) => {
    const team = [...exclusives.get(floor.id)];
    const finals = finalOf(floor, pokemonOf);
    while (team.length + finals.length < floor.boss.count)
      team.push(...takeDistinct([drafted, reserve], [...team, ...finals]));
    return [...team, ...finals].map((pokemon) => pokemon.id);
  });
}
