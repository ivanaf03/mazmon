import { COMBAT_EVENTS } from '../events.js';
import { BLUNDER_TALLIES, HOLDERS, isEnemyHit } from './holders.js';

function tallyOutcome(kind, holder, id) {
  return { kind, targetId: holder.id, id };
}

export const TALLY_HANDLERS = Object.freeze({
  streakPower: [
    {
      on: COMBAT_EVENTS.hit,
      holder: HOLDERS.attacker,
      apply: ({ id }, { attacker }) => [tallyOutcome('tally', attacker, id)],
    },
    {
      on: COMBAT_EVENTS.hurt,
      holder: HOLDERS.target,
      when: isEnemyHit,
      ignoresRest: true,
      apply: ({ id }, { target }) => [tallyOutcome('clearTally', target, id)],
    },
  ],
  blunderPower: [
    {
      on: COMBAT_EVENTS.fire,
      holder: HOLDERS.attacker,
      apply(effect, { attacker }) {
        const { pending, armed } = BLUNDER_TALLIES;
        const hasMissed = attacker.held.countOf(pending) > 0;
        const arming = hasMissed ? [tallyOutcome('tally', attacker, armed)] : [];
        return [...arming, tallyOutcome('tally', attacker, pending)];
      },
    },
    {
      on: COMBAT_EVENTS.hit,
      holder: HOLDERS.attacker,
      apply: (effect, { attacker }) =>
        Object.values(BLUNDER_TALLIES).map((id) => tallyOutcome('clearTally', attacker, id)),
    },
  ],
});
