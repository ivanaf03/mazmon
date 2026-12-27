import { NO_EFFECTS, experienceMultiplier } from '../combat/held/heldEffects.js';
import { resizeHealth } from '../combat/health.js';
import { bestBenchShare } from './heldItems.js';
import { isMemberDefeated } from './team.js';

const NOTHING_HELD = () => NO_EFFECTS;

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

function shareFor(member, { share, floorLevel, effects }, rules) {
  if (isMemberDefeated(member)) return 0;
  const isBehind = floorLevel - member.level >= rules.catchUp.levelGap;
  const boosted = share * experienceMultiplier(effects);
  return isBehind ? boosted * rules.catchUp.multiplier : boosted;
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

function levelUpsBetween(before, after) {
  return after.flatMap((member, index) => {
    const from = before[index].level;
    return member.level > from ? [{ index, from, to: member.level }] : [];
  });
}

export function trainLeader(team, levels, context) {
  const members = team.members.map((member, index) => {
    if (index !== team.leader) return member;
    const amount = levelsCost(member.level, member.level + levels, context.rules);
    return gainExperience(member, amount, context);
  });
  return { team: { ...team, members }, levelUps: levelUpsBetween(team.members, members) };
}

export function shareExperience(team, amount, context) {
  const { floorLevel, rules, effectsOf = NOTHING_HELD } = context;
  const living = team.members.filter((member) => !isMemberDefeated(member));
  const benchShare = Math.max(rules.benchShare, bestBenchShare(living, effectsOf));
  const members = team.members.map((member, index) => {
    const share = index === team.leader ? rules.activeShare : benchShare;
    const earned = shareFor(member, { share, floorLevel, effects: effectsOf(member) }, rules);
    return gainExperience(member, amount * earned, context);
  });
  return { team: { ...team, members }, levelUps: levelUpsBetween(team.members, members) };
}

export function experienceRatio({ level, experience }, rules) {
  return experience / levelCost(level, rules);
}

export function isDangerous(level, leaderLevel, { levelGap }) {
  return level - leaderLevel >= levelGap;
}
