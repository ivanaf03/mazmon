import { distanceBetween } from '../../../core/combat/geometry.js';
import { angleBetween, directionBetween } from '../../../core/movement/direction.js';
import { orbitPoint, spinAwayFrom } from '../../../core/tactics/positioning.js';
import { feetOf } from '../../rooms/navigator.js';
import { STILL, atPace } from './pace.js';

const SPINS = [-1, 0, 1];

export function createCircling(target, { rules, senses, navigator }) {
  let drift = 0;
  let driftsUntil = 0;

  function refreshDrift(now) {
    if (now < driftsUntil) return;
    drift = SPINS[Math.floor(senses.roll() * SPINS.length)];
    driftsUntil = now + rules.driftMs;
  }

  function spinOf(actor) {
    const angles = senses.alliesOf(actor).map((ally) => angleBetween(target, ally.actor));
    return spinAwayFrom(angleBetween(target, actor), angles, rules.minimumGap) || drift;
  }

  return {
    moveOf(actor, { radius, pace }) {
      refreshDrift(senses.now());
      const feet = feetOf(actor);
      const mode = actor.movementMode;
      if (distanceBetween(actor, target) > radius + rules.approachMargin)
        return atPace(navigator.moveToward(feet, feetOf(target), mode), pace);
      const spin = spinOf(actor);
      const point = orbitPoint(target, actor, { radius, spin, stride: rules.stride });
      if (distanceBetween(actor, point) <= rules.tolerance) return STILL;
      const direction = directionBetween(actor, point);
      if (navigator.canStep(feet, direction, { distance: rules.lookahead, mode }))
        return atPace(direction, pace);
      drift = -spin;
      return STILL;
    },
  };
}
