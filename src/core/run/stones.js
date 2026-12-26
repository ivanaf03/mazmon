import { pickOne } from '../random/pick.js';
import { createRandom } from '../random/rng.js';

function stoneChannel(floor, cell) {
  return `stone/${floor}/${cell}`;
}

function typesInDemand(team) {
  const types = team.flatMap(({ evolutions }) => evolutions.flatMap((target) => target.types));
  return [...new Set(types)].sort();
}

export function rollStone({ seed, floor, cell, types, team }, { chance, stoneTeamBias }) {
  const roll = createRandom(seed).channel(stoneChannel(floor, cell));
  if (roll() >= chance) return null;
  const wanted = typesInDemand(team);
  const favorsTeam = roll() < stoneTeamBias && wanted.length > 0;
  return pickOne(favorsTeam ? wanted : types, roll);
}
