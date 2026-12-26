import { NO_EFFECTS, benchShareOf, healingMultiplier } from '../combat/held/heldEffects.js';
import { createRandom } from '../random/rng.js';
import { pickOne } from '../random/pick.js';
import { replace } from './team.js';

export function rollHeldItem({ seed, floor, cell, itemIds }) {
  return pickOne(itemIds, createRandom(seed).channel(`item/${floor}/${cell}`));
}

export function holdItem(team, index, itemId) {
  const member = team.members[index];
  return member ? replace(team, index, { ...member, heldItem: itemId }) : team;
}

export function createHeldLookup(getItem) {
  const effectsOf = ({ heldItem }) => (heldItem === null ? NO_EFFECTS : getItem(heldItem).effects);
  return { effectsOf, healingOf: (member) => healingMultiplier(effectsOf(member)) };
}

export function bestBenchShare(members, effectsOf) {
  return Math.max(0, ...members.map((member) => benchShareOf(effectsOf(member))));
}
