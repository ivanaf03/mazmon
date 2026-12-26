import { feetOf } from '../../rooms/navigator.js';
import { atPace } from './pace.js';

const BLOCK_RULE = 'block';

export function createCover(target, { rules, senses, navigator }) {
  let route = null;
  let hidesUntil = null;
  let restsUntil = 0;
  let checksAt = 0;

  function leave() {
    route = null;
    hidesUntil = null;
  }

  function refresh(actor, now) {
    if (now < checksAt) return;
    checksAt = now + rules.refreshMs;
    const isExposed = navigator.hasClearShot(target, actor, BLOCK_RULE);
    if (route && !isExposed) return;
    const search = { from: feetOf(actor), threat: target, mode: actor.movementMode };
    route = navigator.routeToCover(search, rules);
  }

  return {
    leave,
    moveOf(actor) {
      const now = senses.now();
      if (now < restsUntil || senses.alliesOf(actor).length === 0) return null;
      if (hidesUntil !== null && now >= hidesUntil) {
        leave();
        restsUntil = now + rules.restMs;
        return null;
      }
      refresh(actor, now);
      if (!route) return null;
      hidesUntil ??= now + rules.hideMs;
      return atPace(navigator.follow(route, feetOf(actor)), rules.pace);
    },
  };
}
