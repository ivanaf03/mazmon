import { damage, leaderOf } from './team.js';

export function altarCost({ health }, { healthCost }) {
  return Math.ceil(health.max * healthCost);
}

export function canPayAltar(member, rules) {
  return member.health.current > altarCost(member, rules);
}

export function payAltar(team, rules) {
  const leader = leaderOf(team);
  return canPayAltar(leader, rules) ? damage(team, team.leader, altarCost(leader, rules)) : team;
}
