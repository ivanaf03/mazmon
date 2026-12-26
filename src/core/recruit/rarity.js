const FULL_CHANCE = 100;

export function createChanceTable(pool, weights) {
  const rarities = Object.keys(weights);
  const present = new Set(pool.map((pokemon) => pokemon.rarity));
  const totalWeight = rarities
    .filter((rarity) => present.has(rarity))
    .reduce((sum, rarity) => sum + weights[rarity], 0);
  return {
    byRarity: Object.fromEntries(
      rarities.map((rarity) => [
        rarity,
        present.has(rarity) ? (weights[rarity] / totalWeight) * FULL_CHANCE : 0,
      ]),
    ),
  };
}
