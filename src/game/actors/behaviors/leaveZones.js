import { areaAround, waysOut } from '../../../core/tactics/threats.js';
import { feetOf } from '../../rooms/navigator.js';

export function createZoneExit({ rules, senses, navigator, hurtRadius }) {
  let noticedAt = null;

  return {
    moveOf(actor) {
      const zone = areaAround(actor, senses.dangers().zones, hurtRadius);
      if (!zone) {
        noticedAt = null;
        return null;
      }
      noticedAt ??= senses.now();
      if (senses.now() - noticedAt < rules.zoneReactionMs) return null;
      const step = { distance: rules.lookahead, mode: actor.movementMode };
      return (
        waysOut(zone, actor).find((way) => navigator.canStep(feetOf(actor), way, step)) ?? null
      );
    },
  };
}
