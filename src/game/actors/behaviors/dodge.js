import { areaAround, incomingShots, sidesteps, waysOut } from '../../../core/tactics/threats.js';
import { feetOf } from '../../rooms/navigator.js';
import { atPace } from './pace.js';

export function createDodge({ rules, senses, navigator, hurtRadius }) {
  let step = null;
  let restsUntil = 0;

  function canStep(actor, direction) {
    return navigator.canStep(feetOf(actor), direction, {
      distance: rules.lookahead,
      mode: actor.movementMode,
    });
  }

  function escapesFrom(actor) {
    const { shots, landings } = senses.dangers();
    const landing = areaAround(actor, landings, hurtRadius);
    if (landing) return waysOut(landing, actor);
    const incoming = incomingShots(actor, shots, { hurtRadius, horizonMs: rules.horizonMs });
    const threat = incoming.find(({ shot }) => navigator.hasClearShot(shot, actor, shot.rule));
    return threat ? sidesteps(threat) : [];
  }

  function notice(actor, now) {
    if (now < restsUntil || escapesFrom(actor).length === 0) return;
    if (senses.roll() >= rules.chance) {
      restsUntil = now + rules.missedRestMs;
      return;
    }
    const startsAt = now + rules.reactionMs;
    step = { direction: null, startsAt, endsAt: startsAt + rules.durationMs };
  }

  function rest(now) {
    step = null;
    restsUntil = now + rules.restMs;
  }

  return {
    moveOf(actor) {
      const now = senses.now();
      if (step && now >= step.endsAt) rest(now);
      if (!step) notice(actor, now);
      if (!step || now < step.startsAt) return null;
      step.direction ??= escapesFrom(actor).find((direction) => canStep(actor, direction)) ?? null;
      if (step.direction) return atPace(step.direction, rules.pace);
      step = null;
      return null;
    },
  };
}
