import { pickOne, pickWeighted } from '../random/pick.js';

export function pickByRarity(items, weights, roll) {
  const present = Object.keys(weights).filter((rarity) =>
    items.some((item) => item.rarity === rarity),
  );
  const rarity = pickWeighted(present, (candidate) => weights[candidate], roll);
  return pickOne(
    items.filter((item) => item.rarity === rarity),
    roll,
  );
}

export function rarityChance(rarity, weights) {
  const total = Object.values(weights).reduce((sum, weight) => sum + weight, 0);
  return weights[rarity] / total;
}
