import { resizeHealth } from '../combat/health.js';
import { isMemberDefeated } from './team.js';

export function levelCost(level, { cost }) {
  return cost.base + cost.perLevel * level;
}

function levelsCost(from, to, rules) {
  let total = 0;
  for (let level = from; level < to; level += 1) total += levelCost(level, rules);
  return total;
}

export function floorExperience({ startLevel, bossLevel }, rules) {
  const total = levelsCost(startLevel, bossLevel, rules);
  return { rooms: total * rules.roomsShare, bosses: total * rules.bossShare };
}

function shareFor(member, { isActive, floorLevel }, rules) {
  if (isMemberDefeated(member)) return 0;
  const share = isActive ? rules.activeShare : rules.benchShare;
  const isBehind = floorLevel - member.level >= rules.catchUp.levelGap;
  return isBehind ? share * rules.catchUp.multiplier : share;
}

function climb({ level, experience }, cap, rules) {
  let next = { level, experience };
  while (next.level < cap && next.experience >= levelCost(next.level, rules)) {
    next = {
      level: next.level + 1,
      experience: next.experience - levelCost(next.level, rules),
    };
  }
  return next.level >= cap ? { level: next.level, experience: 0 } : next;
}

function gainExperience(member, amount, { cap, rules, maxHealthOf }) {
  if (amount === 0) return member;
  const climbed = climb({ ...member, experience: member.experience + amount }, cap, rules);
  if (climbed.level === member.level) return { ...member, ...climbed };
  const health = resizeHealth(member.health, maxHealthOf(member.pokemonId, climbed.level));
  return { ...member, ...climbed, health };
}

export function shareExperience(team, amount, context) {
  const { floorLevel, rules } = context;
  const members = team.members.map((member, index) => {
    const share = shareFor(member, { isActive: index === team.leader, floorLevel }, rules);
    return gainExperience(member, amount * share, context);
  });
  const levelUps = members.flatMap((member, index) => {
    const from = team.members[index].level;
    return member.level > from ? [{ index, from, to: member.level }] : [];
  });
  return { team: { ...team, members }, levelUps };
}

export function experienceRatio({ level, experience }, rules) {
  return experience / levelCost(level, rules);
}

export function isDangerous(level, leaderLevel, { levelGap }) {
  return level - leaderLevel >= levelGap;
}
