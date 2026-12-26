import { distanceBetween } from '../../../core/combat/geometry.js';
import { directionBetween } from '../../../core/movement/direction.js';
import { guardPoint, nearestTo } from '../../../core/tactics/positioning.js';
import { COMBAT_STYLES } from '../../../core/tactics/styles.js';
import { feetOf } from '../../rooms/navigator.js';
import { STILL, atPace } from './pace.js';

export function createGuard(target, { rules, senses, navigator }) {
  function wardOf(actor) {
    const wards = senses.alliesOf(actor).filter(({ style }) => style !== COMBAT_STYLES.tank);
    return nearestTo(
      actor,
      wards.map((ward) => ward.actor),
    );
  }

  return {
    moveOf(actor) {
      const ward = wardOf(actor);
      if (!ward) return null;
      const post = guardPoint(target, ward, rules);
      if (distanceBetween(actor, post) <= rules.tolerance) return STILL;
      const direction = directionBetween(actor, post);
      const step = { distance: rules.lookahead, mode: actor.movementMode };
      if (!navigator.canStep(feetOf(actor), direction, step)) return null;
      return atPace(direction, rules.pace);
    },
  };
}
