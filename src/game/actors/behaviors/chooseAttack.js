import { distanceBetween } from '../../../core/combat/geometry.js';
import { flightMsOf, leadPoint } from '../../../core/tactics/aim.js';
import { createReachCheck } from './reach.js';

export function createAttackChoice(target, slots, { lead, warningMs, senses, navigator, ...plan }) {
  const attacks = slots.map((slot) => slot.attack);
  const checkReach = createReachCheck(target, {
    reaches: attacks.map((attack) => attack.range + plan.hurtRadius),
    rules: attacks.map((attack) => attack.obstacles),
    navigator,
  });
  let favorite = 0;
  let wasCharging = false;

  function refreshFavorite({ charging }) {
    if (charging && !wasCharging) favorite = Math.floor(senses.roll() * attacks.length);
    wasCharging = charging;
  }

  function aimWith({ attack, warningMs: ownWarningMs = warningMs }, actor) {
    const delayMs = ownWarningMs + flightMsOf(attack, distanceBetween(actor, target));
    const ahead = leadPoint(target, target.body.velocity, { ...lead, delayMs });
    return navigator.hasClearShot(actor, ahead, attack.obstacles) ? ahead : target;
  }

  return (actor) => {
    refreshFavorite(actor);
    const inReach = checkReach(actor);
    const chosen = inReach[favorite] ? favorite : inReach.indexOf(true);
    return {
      attacks: inReach.map((unused, index) => index === chosen),
      aim: aimWith(slots[Math.max(0, chosen)], actor),
    };
  };
}
