import { pickOne } from '../random/pick.js';
import { createRandom } from '../random/rng.js';

function stoneChannel(floor, cell) {
  return `stone/${floor}/${cell}`;
}

function typesInDemand(team) {
  const types = team.flatMap(({ evolutions }) => evolutions.flatMap((target) => target.types));
  return [...new Set(types)].sort();
}

export function rollStone({ seed, floor, cell, types, team }, { stoneTeamBias }) {
  const roll = createRandom(seed).channel(stoneChannel(floor, cell));
  const wanted = typesInDemand(team);
  const favorsTeam = roll() < stoneTeamBias && wanted.length > 0;
  return pickOne(favorsTeam ? wanted : types, roll);
}
