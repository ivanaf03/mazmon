import { NO_STATUSES } from '../combat/effects/statuses.js';
import { createHealth, healHealth, isDead, takeDamage } from '../combat/health.js';

const NOBODY = -1;
const NO_BOOST = () => 1;

export function createMember(pokemonId, { level, maxHealth }) {
  return {
    pokemonId,
    level,
    experience: 0,
    health: createHealth(maxHealth),
    statuses: NO_STATUSES,
    cooldowns: [],
    heldItem: null,
    heldBerry: null,
  };
}

export function createTeam(member) {
  return { members: [member], leader: 0, switchReadyAt: 0 };
}

export function leaderOf(team) {
  return team.members[team.leader];
}

export function isMemberDefeated(member) {
  return isDead(member.health);
}

export function isFull(team, maxSize) {
  return team.members.length >= maxSize;
}

export function add(team, member, maxSize) {
  if (isFull(team, maxSize)) return team;
  return { ...team, members: [...team.members, member] };
}

export function replace(team, index, member) {
  if (!team.members[index]) return team;
  const members = team.members.map((current, position) => (position === index ? member : current));
  return { ...team, members };
}

function swappedIndex(index, first, second) {
  if (index === first) return second;
  return index === second ? first : index;
}

export function swapMembers(team, first, second) {
  if (first === second || !team.members[first] || !team.members[second]) return team;
  const members = team.members.map(
    (member, index) => team.members[swappedIndex(index, first, second)],
  );
  return { ...team, members, leader: swappedIndex(team.leader, first, second) };
}

function updateMember(team, index, change) {
  const member = team.members[index];
  return member ? replace(team, index, change(member)) : team;
}

export function damage(team, index, amount) {
  return updateMember(team, index, (member) => {
    const health = takeDamage(member.health, amount);
    return { ...member, health, statuses: isDead(health) ? NO_STATUSES : member.statuses };
  });
}

export function heal(team, index, amount) {
  return updateMember(team, index, (member) =>
    isMemberDefeated(member) ? member : { ...member, health: healHealth(member.health, amount) },
  );
}

export function revive(team, index, ratio) {
  return updateMember(team, index, (member) => {
    if (!isMemberDefeated(member)) return member;
    const restored = Math.ceil(member.health.max * ratio);
    return { ...member, health: healHealth(member.health, restored) };
  });
}

export function firstDefeated(team) {
  return team.members.findIndex(isMemberDefeated);
}

export function healLiving(team, ratio, boostOf = NO_BOOST) {
  return team.members.reduce(
    (healed, member, index) =>
      heal(healed, index, Math.round(member.health.max * ratio * boostOf(member))),
    team,
  );
}

export function nextAlive(team) {
  const count = team.members.length;
  for (let step = 1; step < count; step += 1) {
    const index = (team.leader + step) % count;
    if (!isMemberDefeated(team.members[index])) return index;
  }
  return NOBODY;
}

export function isDefeated(team) {
  return team.members.every(isMemberDefeated);
}

export function canSwitch(team, index, now) {
  const member = team.members[index];
  if (!member || index === team.leader || isMemberDefeated(member)) return false;
  return now >= team.switchReadyAt;
}

function bringIn(team, index, { now, invulnerabilityMs }) {
  const shielded = updateMember(team, index, (member) => ({
    ...member,
    health: { ...member.health, invulnerableUntil: now + invulnerabilityMs },
  }));
  return { ...shielded, leader: index };
}

export function switchTo(team, index, timing) {
  if (!canSwitch(team, index, timing.now)) return team;
  return { ...bringIn(team, index, timing), switchReadyAt: timing.now + timing.cooldownMs };
}

export function sendNextIn(team, timing) {
  const index = nextAlive(team);
  return index === NOBODY ? team : bringIn(team, index, timing);
}
