import { isDefeated } from '../combatant.js';
import { MATCHUPS } from '../effectiveness.js';
import { COMBAT_EVENTS } from '../events.js';

const MINIMUM_AMOUNT = 1;
export const HOLDERS = Object.freeze({ attacker: 'attacker', target: 'target' });

function grownAmount({ amount }, { combatant }) {
  return Math.max(MINIMUM_AMOUNT, Math.round(amount * combatant.growth));
}

function isStandingWeaknessHit({ target, damage }) {
  return damage.matchup === MATCHUPS.effective && !isDefeated(target.combatant);
}

export const HELD_HANDLERS = Object.freeze({
  healOnHit: {
    on: COMBAT_EVENTS.hit,
    holder: HOLDERS.attacker,
    apply: (effect, { attacker }) => [
      { kind: 'heal', targetId: attacker.id, amount: grownAmount(effect, attacker) },
    ],
  },
  recoil: {
    on: COMBAT_EVENTS.hit,
    holder: HOLDERS.attacker,
    apply: ({ healthRatio }, { attacker }) => [
      {
        kind: 'wear',
        targetId: attacker.id,
        amount: Math.ceil(attacker.combatant.health.max * healthRatio),
      },
    ],
  },
  stunOnHit: {
    on: COMBAT_EVENTS.hit,
    holder: HOLDERS.attacker,
    apply({ chance, durationMs }, { target, roll }) {
      if (roll() >= chance) return [];
      return [{ kind: 'applyStatus', targetId: target.id, effect: { id: 'stun', durationMs } }];
    },
  },
  rage: {
    on: COMBAT_EVENTS.hit,
    holder: HOLDERS.target,
    when: isStandingWeaknessHit,
    apply({ multiplier, durationMs }, { target }) {
      const effect = { id: 'rage', durationMs, damageMultiplier: multiplier };
      return [{ kind: 'applyStatus', targetId: target.id, effect }];
    },
  },
  healOnWeakness: {
    on: COMBAT_EVENTS.hit,
    holder: HOLDERS.target,
    when: isStandingWeaknessHit,
    apply: (effect, { target }) => [
      { kind: 'heal', targetId: target.id, amount: grownAmount(effect, target) },
    ],
  },
  thorns: {
    on: COMBAT_EVENTS.hurt,
    holder: HOLDERS.target,
    apply(effect, { attacker, target }) {
      if (attacker === null) return [];
      return [
        {
          kind: 'retaliate',
          attackerId: target.id,
          targetId: attacker.id,
          amount: grownAmount(effect, target),
        },
      ];
    },
  },
});

const PERIODIC_OUTCOMES = {
  regen: () => 'heal',
  typeRegen: ({ type }, { types }) => (types.includes(type) ? 'heal' : null),
  typeWear: ({ type }, { types }) => (types.includes(type) ? null : 'wear'),
};

export function periodicOutcomes(effect, fighter) {
  const kind = PERIODIC_OUTCOMES[effect.id]?.(effect, fighter.combatant) ?? null;
  return kind === null
    ? []
    : [{ kind, targetId: fighter.id, amount: grownAmount(effect, fighter) }];
}
