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

function weightsOf(roomClass, { weights, specialWeights }) {
  return roomClass === ROOM_CLASSES.combat ? weights : specialWeights[roomClass];
}

function rewardsFor({ roomClass }, rules, roll) {
  const weights = weightsOf(roomClass, rules);
  if (!weights) return rules.fixed[roomClass] ?? NO_REWARDS;
  return [pickWeighted(Object.keys(weights), (kind) => weights[kind], roll)];
}

function allyFor({ roomClass }, { rules, rollers }, roll) {
  const { usual, ahead, rare, legend } = rollers;
  const special = {
    [ROOM_CLASSES.secret]: ahead,
    [ROOM_CLASSES.altar]: rare,
    [ROOM_CLASSES.legend]: legend,
  };
  return rules.fixedAllies[roomClass] ?? (special[roomClass] ?? usual)(roll);
}

export function planRewards(rooms, { rules, rollers }, roll) {
  return new Map(
    rooms.map((room) => {
      const rewards = rewardsFor(room, rules, roll);
      const ally = rewards.includes(REWARD_KINDS.ally)
        ? allyFor(room, { rules, rollers }, roll)
        : null;
      return [room.cell, { rewards, ally }];
    }),
  );
}
