import { isDefeated } from '../combatant.js';
import { MATCHUPS } from '../effectiveness.js';
import { COMBAT_EVENTS } from '../events.js';
import { AREA_HANDLERS } from './heldAreas.js';
import { SHOT_HANDLERS } from './heldShots.js';
import { STATUS_HANDLERS } from './heldStatuses.js';
import { TALLY_HANDLERS } from './heldTallies.js';
import { HOLDERS, healthPortion, isElite, isEnemyHit } from './holders.js';

function isStandingWeaknessHit({ target, damage }) {
  return damage.matchup === MATCHUPS.effective && !isDefeated(target.combatant);
}

function isCapturableHit({ target }) {
  return !isElite(target) && !isDefeated(target.combatant);
}

const HELD_HANDLERS = Object.freeze({
  ...AREA_HANDLERS,
  ...SHOT_HANDLERS,
  ...STATUS_HANDLERS,
  ...TALLY_HANDLERS,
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
  echo: {
    on: COMBAT_EVENTS.fire,
    holder: HOLDERS.attacker,
    apply({ chance, delayMs }, { attacker, attack, roll }) {
      if (roll() >= chance) return [];
      return [{ kind: 'repeat', delayMs, attackerId: attacker.id, attack }];
    },
  },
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
  healOnHurt: {
    on: COMBAT_EVENTS.hurt,
    holder: HOLDERS.target,
    when: isEnemyHit,
    apply: (effect, { target }) => [
      { kind: 'heal', targetId: target.id, amount: healthPortion(effect, target) },
    ],
  },
  bloomOnKill: {
    on: COMBAT_EVENTS.kill,
    holder: HOLDERS.attacker,
    apply(effect, { attacker, target }) {
      const { lifeMs, radius, boostMultiplier, boostMs } = effect;
      const boost = { id: 'rage', durationMs: boostMs, damageMultiplier: boostMultiplier };
      return [
        {
          kind: 'bloom',
          centerId: target.id,
          team: attacker.team,
          flower: { lifeMs, radius, amount: healthPortion(effect, attacker) },
          boost: boostMultiplier > 1 ? boost : null,
        },
      ];
    },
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
  cleanse: () => 'cleanse',
};

export function periodicOutcomes(effect, fighter) {
  const kind = PERIODIC_OUTCOMES[effect.id]?.(effect, fighter.combatant) ?? null;
  if (kind === null) return [];
  const outcome = { kind, targetId: fighter.id };
  if (effect.healthRatio === undefined) return [outcome];
  return [{ ...outcome, amount: healthPortion(effect, fighter) }];
}
