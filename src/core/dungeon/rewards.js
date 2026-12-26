import { pickWeighted } from '../random/pick.js';
import { ROOM_CLASSES } from './layout.js';

export const REWARD_KINDS = Object.freeze({
  ally: 'ally',
  item: 'item',
  stone: 'stone',
  revive: 'revive',
});

const NO_REWARDS = Object.freeze([]);

export function rewardChance(kind, { weights }) {
  const total = Object.values(weights).reduce((sum, weight) => sum + weight, 0);
  return weights[kind] / total;
}

function rewardsFor({ roomClass }, { weights, fixed }, roll) {
  if (roomClass !== ROOM_CLASSES.combat) return fixed[roomClass] ?? NO_REWARDS;
  return [pickWeighted(Object.keys(weights), (kind) => weights[kind], roll)];
}

export function planRewards(rooms, { rules, rollAlly }, roll) {
  return new Map(
    rooms.map((room) => {
      const rewards = rewardsFor(room, rules, roll);
      const ally = rewards.includes(REWARD_KINDS.ally) ? rollAlly(roll) : null;
      return [room.cell, { rewards, ally }];
    }),
  );
}
