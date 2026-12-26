import { isWithinStrength } from '../dungeon/rating.js';
import { pickOne, pickWeighted } from '../random/pick.js';
import { createChanceTable } from './rarity.js';

const LEGENDARY = 'legendary';

function canJoinOn(pokemon, { floor, strength }, { legendaryFromFloor }) {
  if (pokemon.rarity === LEGENDARY) return floor >= legendaryFromFloor;
  return isWithinStrength(pokemon, strength);
}

export function allyFloors(pokemon, floors, rules) {
  return floors
    .filter(({ id, strength }) => canJoinOn(pokemon, { floor: id, strength }, rules))
    .map(({ id }) => id);
}

function createRarityPicker(pool, rarityWeights) {
  const { byRarity } = createChanceTable(pool, rarityWeights);
  const rarities = Object.keys(byRarity).filter((rarity) => byRarity[rarity] > 0);
  const poolByRarity = new Map(
    rarities.map((rarity) => [rarity, pool.filter((pokemon) => pokemon.rarity === rarity)]),
  );
  return (roll) => {
    const rarity = pickWeighted(rarities, (name) => byRarity[name], roll);
    return pickOne(poolByRarity.get(rarity), roll).id;
  };
}

export function createAllyRoller({ pool, floor, floors }, rules) {
  const { surprise, rarityWeights } = rules;
  const strengthOf = (id) => floors[Math.min(id, floors.length) - 1].strength;
  const pickerFor = (strength) =>
    createRarityPicker(
      pool.filter((pokemon) => canJoinOn(pokemon, { floor, strength }, rules)),
      rarityWeights,
    );
  const pickUsual = pickerFor(strengthOf(floor));
  const pickSurprise = pickerFor(strengthOf(floor + surprise.floorsAhead));

  function rollGuaranteedAlly(roll) {
    return roll() < surprise.chance ? pickSurprise(roll) : pickUsual(roll);
  }

  function rollAlly(roll, chance) {
    return roll() < chance ? rollGuaranteedAlly(roll) : null;
  }

  return { rollAlly, rollGuaranteedAlly };
}
