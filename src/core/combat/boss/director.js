import { pointAt } from '../geometry.js';
import { anyAreaContains } from './areas.js';
import { isInArena } from './arena.js';

const FULL_TURN = Math.PI * 2;

export function hasSafeSpot({ areas, from, reach, arena, hurtRadius }, { directions, rings }) {
  const isSafe = (point) => isInArena(point, arena) && !anyAreaContains(areas, point, hurtRadius);
  if (isSafe(from)) return true;
  return Array.from({ length: rings * directions }, (unused, index) => {
    const ring = Math.floor(index / directions) + 1;
    const angle = (FULL_TURN * (index % directions)) / directions;
    return pointAt(from, angle, (reach * ring) / rings);
  }).some(isSafe);
}

export function createDirector({ launchGapMs, safeSampling }) {
  const members = new Map();
  let sinceLaunchMs = Infinity;

  function partnersOf(id) {
    return [...members].filter(([other]) => other !== id).map(([, member]) => member);
  }

  return {
    join: (id, dangerAreas) => members.set(id, { dangerAreas, isLarge: false }),
    leave: (id) => members.delete(id),
    advance(delta) {
      sinceLaunchMs += delta;
    },
    allows(id, attack) {
      const partners = partnersOf(id);
      if (partners.length === 0) return true;
      if (sinceLaunchMs < launchGapMs) return false;
      return !attack.isLarge || !partners.some((partner) => partner.isLarge);
    },
    begin(id, attack) {
      sinceLaunchMs = 0;
      members.get(id).isLarge = attack.isLarge;
    },
    finish(id) {
      if (members.has(id)) members.get(id).isLarge = false;
    },
    leavesSafePath(id, step, { player, reach, arena, hurtRadius }) {
      const theirs = partnersOf(id).flatMap((partner) => partner.dangerAreas());
      if (theirs.length === 0 || !step.areas) return true;
      const areas = [...theirs, ...step.areas];
      const situation = { areas, from: player, reach: reach(step.warnMs), arena, hurtRadius };
      return hasSafeSpot(situation, safeSampling);
    },
  };
}
