import { isDefeated } from '../combatant.js';
import { scaleEffect } from '../effects/scaleEffect.js';
import { MATCHUPS } from '../effectiveness.js';
import { COMBAT_EVENTS } from '../events.js';
import { AREA_HANDLERS } from './heldAreas.js';
import { HOLDERS, healthPortion, isElite, isEnemyHit } from './holders.js';

function isStandingWeaknessHit({ target, damage }) {
  return damage.matchup === MATCHUPS.effective && !isDefeated(target.combatant);
}

function isCapturableHit({ target }) {
  return !isElite(target) && !isDefeated(target.combatant);
}

function afflictOnHit(statusId) {
  return {
    on: COMBAT_EVENTS.hit,
    holder: HOLDERS.attacker,
    apply(effect, { attacker, target, roll }) {
      const { chance, ...settings } = effect;
      if (roll() >= chance) return [];
      const status = scaleEffect({ ...settings, id: statusId }, attacker.combatant.growth);
      return [{ kind: 'applyStatus', targetId: target.id, effect: status }];
    },
  };
}

const HELD_HANDLERS = Object.freeze({
  ...AREA_HANDLERS,
  healOnHit: {
    on: COMBAT_EVENTS.hit,
    holder: HOLDERS.attacker,
    apply: (effect, { attacker }) => [
      { kind: 'heal', targetId: attacker.id, amount: healthPortion(effect, attacker) },
    ],
  },
  lifesteal: {
    on: COMBAT_EVENTS.hit,
    holder: HOLDERS.attacker,
    apply({ share }, { attacker, damage, roll }) {
      const amount = Math.floor(damage.amount * share + roll());
      return amount === 0 ? [] : [{ kind: 'heal', targetId: attacker.id, amount }];
    },
  },
  healOnKill: {
    on: COMBAT_EVENTS.kill,
    holder: HOLDERS.attacker,
    apply: (effect, { attacker }) => [
      { kind: 'heal', targetId: attacker.id, amount: healthPortion(effect, attacker) },
    ],
  },
  rechargeOnKill: {
    on: COMBAT_EVENTS.kill,
    holder: HOLDERS.attacker,
    apply: (effect, { attacker }) => [{ kind: 'recharge', targetId: attacker.id }],
  },
  capture: {
    on: COMBAT_EVENTS.hit,
    holder: HOLDERS.attacker,
    when: isCapturableHit,
    apply({ healthRatio, delayMs }, { attacker, target }) {
      const { current, max } = target.combatant.health;
      if (current >= max * healthRatio) return [];
      return [{ kind: 'capture', delayMs, attackerId: attacker.id, targetId: target.id }];
    },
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
  stunOnHit: afflictOnHit('stun'),
  burnOnHit: afflictOnHit('burn'),
  slowOnHit: afflictOnHit('slow'),
  echo: {
    on: COMBAT_EVENTS.fire,
    holder: HOLDERS.attacker,
    apply({ chance, delayMs }, { attacker, attack, roll }) {
      if (roll() >= chance) return [];
      return [{ kind: 'repeat', delayMs, attackerId: attacker.id, attack }];
    },
  },
  streakPower: [
    {
      on: COMBAT_EVENTS.hit,
      holder: HOLDERS.attacker,
      apply: ({ id }, { attacker }) => [{ kind: 'tally', targetId: attacker.id, id }],
    },
    {
      on: COMBAT_EVENTS.hurt,
      holder: HOLDERS.target,
      when: isEnemyHit,
      ignoresRest: true,
      apply: ({ id }, { target }) => [{ kind: 'clearTally', targetId: target.id, id }],
    },
  ],
  surgeOnKill: {
    on: COMBAT_EVENTS.kill,
    holder: HOLDERS.attacker,
    apply({ multiplier, speedMultiplier, durationMs }, { attacker }) {
      const effect = { id: 'rage', durationMs, damageMultiplier: multiplier, speedMultiplier };
      return [{ kind: 'applyStatus', targetId: attacker.id, effect }];
    },
  },
  vanish: {
    on: COMBAT_EVENTS.hurt,
    holder: HOLDERS.target,
    when: isEnemyHit,
    apply({ speedMultiplier, durationMs }, { target }) {
      const effect = { id: 'haste', durationMs, speedMultiplier };
      return [
        { kind: 'protect', targetId: target.id, durationMs },
        { kind: 'applyStatus', targetId: target.id, effect },
      ];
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
      { kind: 'heal', targetId: target.id, amount: healthPortion(effect, target) },
    ],
  },
  thorns: {
    on: COMBAT_EVENTS.hurt,
    holder: HOLDERS.target,
    when: isEnemyHit,
    apply: (effect, { attacker, target }) => [
      {
        kind: 'retaliate',
        attackerId: target.id,
        targetId: attacker.id,
        amount: healthPortion(effect, target),
      },
    ],
  },
});

export function handlersOf({ id }) {
  return [HELD_HANDLERS[id] ?? []].flat();
}

const PERIODIC_OUTCOMES = {
  regen: () => 'heal',
  typeRegen: ({ type }, { types }) => (types.includes(type) ? 'heal' : null),
  typeWear: ({ type }, { types }) => (types.includes(type) ? null : 'wear'),
};

export function periodicOutcomes(effect, fighter) {
  const kind = PERIODIC_OUTCOMES[effect.id]?.(effect, fighter.combatant) ?? null;
  return kind === null
    ? []
    : [{ kind, targetId: fighter.id, amount: healthPortion(effect, fighter) }];
}
