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

export function createRarityPicker(pool, rarityWeights) {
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

export function createAllyRollers({ pool, floor, floors }, rules) {
  const { surprise, rarityWeights, rareRarities, elderId } = rules;
  const strengthOf = (id) => floors[Math.min(id, floors.length) - 1].strength;
  const candidatesFor = (strength) =>
    pool.filter((pokemon) => canJoinOn(pokemon, { floor, strength }, rules));
  const pickerFor = (strength) => createRarityPicker(candidatesFor(strength), rarityWeights);
  const rareCandidates = candidatesFor(strengthOf(floor)).filter(({ rarity }) =>
    rareRarities.includes(rarity),
  );
  const pickUsual = pickerFor(strengthOf(floor));
  const pickSurprise = pickerFor(strengthOf(floor + surprise.floorsAhead));

  return {
    usual: (roll) => (roll() < surprise.chance ? pickSurprise(roll) : pickUsual(roll)),
    ahead: pickSurprise,
    rare: createRarityPicker(rareCandidates, rarityWeights),
    elder: () => elderId,
  };
}
