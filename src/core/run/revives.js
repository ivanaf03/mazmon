import { createRandom } from '../random/rng.js';

export const REVIVE_ID = 'revive';

function reviveChannel(floor, cell) {
  return `revive/${floor}/${cell}`;
}

export function rollRevive({ seed, floor, cell }, { chance }) {
  const roll = createRandom(seed).channel(reviveChannel(floor, cell));
  return roll() < chance;
}
