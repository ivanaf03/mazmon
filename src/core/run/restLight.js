import { pickWeighted } from '../random/pick.js';
import { createRandom } from '../random/rng.js';
import { healLiving, isMemberDefeated, revive } from './team.js';

export function rollRestLight({ seed, floor, cell }, lights) {
  const roll = createRandom(seed).channel(`rest/${floor}/${cell}`);
  return pickWeighted(lights, ({ weight }) => weight, roll);
}

function reviveDefeated(team, ratio) {
  return team.members.reduce(
    (current, member, index) =>
      isMemberDefeated(member) ? revive(current, index, ratio) : current,
    team,
  );
}

export function restTeam(team, { healRatio, revives }, boostOf) {
  const healed = healLiving(team, healRatio, boostOf);
  return revives ? reviveDefeated(healed, healRatio) : healed;
}
