import { NO_STATUSES } from '../combat/effects/statuses.js';
import { leaderOf, replace } from './team.js';

const LAST_HEALTH = 1;

export const DUEL_BLOCKS = Object.freeze({ learned: 'learned', weak: 'weak' });

export function duelPrize({ level }, cap, { levels }) {
  return Math.max(0, Math.min(levels, cap - level));
}

export function duelBlock({ level, health }, cap) {
  if (level >= cap) return DUEL_BLOCKS.learned;
  return health.current <= LAST_HEALTH ? DUEL_BLOCKS.weak : null;
}

export function duelRounds(rivals, sizes) {
  let next = 0;
  return sizes.map((size) => {
    const from = next;
    next += size;
    return rivals.slice(from, next);
  });
}

export function calmLeader(team, until) {
  const leader = leaderOf(team);
  return replace(team, team.leader, {
    ...leader,
    statuses: NO_STATUSES,
    health: { ...leader.health, invulnerableUntil: until },
  });
}
