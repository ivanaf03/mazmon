import { scaleEffect } from '../effects/scaleEffect.js';
import { COMBAT_EVENTS } from '../events.js';
import { fighterEffects, inflictedDurationMultiplier } from './heldEffects.js';
import { HOLDERS } from './holders.js';

const TIME_STATUSES = Object.freeze({ charge: 'timeCharge', rest: 'timeRest' });

function statusOutcome(targetId, effect) {
  return { kind: 'applyStatus', targetId, effect };
}

function afflictOnHit(statusId) {
  return {
    on: COMBAT_EVENTS.hit,
    holder: HOLDERS.attacker,
    apply(effect, { attacker, target, roll }) {
      const { chance, durationMs, ...settings } = effect;
      if (roll() >= chance) return [];
      const lasting = durationMs * inflictedDurationMultiplier(fighterEffects(attacker));
      const status = { ...settings, id: statusId, durationMs: Math.round(lasting) };
      return [statusOutcome(target.id, scaleEffect(status, attacker.combatant.growth))];
    },
  };
}

function burnOf({ statuses }) {
  const { burn } = statuses;
  if (!burn) return null;
  const { durationMs, tickMs, power } = burn;
  return { id: 'burn', durationMs, tickMs, power };
}

export const STATUS_HANDLERS = Object.freeze({
  stunOnHit: afflictOnHit('stun'),
  burnOnHit: afflictOnHit('burn'),
  slowOnHit: afflictOnHit('slow'),
  timeLock: {
    on: COMBAT_EVENTS.hit,
    holder: HOLDERS.attacker,
    ignoresRest: true,
    apply({ hits, windowMs, durationMs, restMs }, { target }) {
      const { [TIME_STATUSES.charge]: charge, [TIME_STATUSES.rest]: rest } =
        target.combatant.statuses;
      if (rest) return [];
      const landed = (charge?.hits ?? 0) + 1;
      const isStopped = landed >= hits;
      const count = {
        id: TIME_STATUSES.charge,
        durationMs: windowMs,
        hits: isStopped ? 0 : landed,
      };
      if (!isStopped) return [statusOutcome(target.id, count)];
      return [
        count,
        { id: 'stun', durationMs },
        { id: TIME_STATUSES.rest, durationMs: durationMs + restMs },
      ].map((effect) => statusOutcome(target.id, effect));
    },
  },
  spreadBurnOnKill: {
    on: COMBAT_EVENTS.kill,
    holder: HOLDERS.attacker,
    apply({ targets, radius }, { attacker, target }) {
      const burn = burnOf(target.combatant);
      if (!burn) return [];
      const spread = { attackerId: attacker.id, fromId: target.id, targets, radius, effect: burn };
      return [{ kind: 'spread', type: 'fire', ...spread }];
    },
  },
});
