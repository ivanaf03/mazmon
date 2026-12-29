import { isWithinStrength } from '../dungeon/rating.js';
import { pickOne, pickWeighted } from '../random/pick.js';
import { createChanceTable } from './rarity.js';

const LEGENDARY = 'legendary';

function canLegendaryJoinOn(floor, { legendaryFromFloor }) {
  return floor >= legendaryFromFloor;
}

function canJoinOn(pokemon, { floor, strength }, rules) {
  if (pokemon.rarity === LEGENDARY) return canLegendaryJoinOn(floor, rules);
  return isWithinStrength(pokemon, strength);
}

function legendsOn(floor, legends, rules) {
  return legends.filter(({ rarity }) => rarity !== LEGENDARY || canLegendaryJoinOn(floor, rules));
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

export function createAllyRollers({ pool, legends, floor, floors }, rules) {
  const { surprise, rarityWeights, rareRarities } = rules;
  const strengthOf = (id) => floors[Math.min(id, floors.length) - 1].strength;
  const candidatesFor = (strength) =>
    pool.filter((pokemon) => canJoinOn(pokemon, { floor, strength }, rules));
  const pickerFor = (strength) => createRarityPicker(candidatesFor(strength), rarityWeights);
  const rareCandidates = candidatesFor(strengthOf(floor)).filter(({ rarity }) =>
    rareRarities.includes(rarity),
  );
  const legendCandidates = legendsOn(floor, legends, rules);
  const pickUsual = pickerFor(strengthOf(floor));
  const pickSurprise = pickerFor(strengthOf(floor + surprise.floorsAhead));

  return {
    usual: (roll) => (roll() < surprise.chance ? pickSurprise(roll) : pickUsual(roll)),
    ahead: pickSurprise,
    rare: createRarityPicker(rareCandidates, rarityWeights),
    legend: (roll) => pickOne(legendCandidates, roll).id,
  };
}
