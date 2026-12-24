const FULL_CHANCE = 100;

function countByRarity(pool) {
  const counts = {};
  for (const pokemon of pool) counts[pokemon.rarity] = (counts[pokemon.rarity] ?? 0) + 1;
  return counts;
}

function chancesByRarity(weights, counts) {
  const rarities = Object.keys(weights);
  const present = rarities.filter((rarity) => counts[rarity] > 0);
  const totalWeight = present.reduce((sum, rarity) => sum + weights[rarity], 0);
  return Object.fromEntries(
    rarities.map((rarity) => [
      rarity,
      present.includes(rarity) ? (weights[rarity] / totalWeight) * FULL_CHANCE : 0,
    ]),
  );
}

export function createChanceTable(pool, weights) {
  const counts = countByRarity(pool);
  const byRarity = chancesByRarity(weights, counts);
  const perPokemon = Object.fromEntries(
    Object.entries(byRarity).map(([rarity, chance]) => [
      rarity,
      chance > 0 ? chance / counts[rarity] : 0,
    ]),
  );
  return { byRarity, perPokemon };
}

export function chanceOf(table, pokemon) {
  return table.perPokemon[pokemon.rarity] ?? 0;
}
