import { pickOne, pickWeighted } from '../random/pick.js';
import { createChanceTable } from './rarity.js';

export function createAllyRoller(pool, { chance, rarityWeights }) {
  const table = createChanceTable(pool, rarityWeights);
  const rarities = Object.keys(table.byRarity).filter((rarity) => table.byRarity[rarity] > 0);
  const poolByRarity = new Map(
    rarities.map((rarity) => [rarity, pool.filter((pokemon) => pokemon.rarity === rarity)]),
  );

  function rollRarity(roll) {
    return pickWeighted(rarities, (rarity) => table.byRarity[rarity], roll);
  }

  function rollGuaranteedAlly(roll) {
    return pickOne(poolByRarity.get(rollRarity(roll)), roll).id;
  }

  function rollAlly(roll, currentChance = chance) {
    if (roll() >= currentChance) return null;
    return rollGuaranteedAlly(roll);
  }

  return { rollRarity, rollAlly, rollGuaranteedAlly };
}
