import { chain } from '../effects/chain.js';
import { COMBAT_EVENTS } from '../events.js';
import { HOLDERS, healthPortion, isEnemyHit } from './holders.js';

const NEAREST = 1;

function everyNth({ id, hits }, holder, outcomes) {
  if (holder.held.countOf(id) + 1 < hits) return [{ kind: 'tally', targetId: holder.id, id }];
  return [{ kind: 'clearTally', targetId: holder.id, id }, ...outcomes];
}

function boltOf(effect, hit, type) {
  return chain.apply(effect, { ...hit, attack: { type } });
}

export const AREA_HANDLERS = Object.freeze({
  chainOnHit: {
    on: COMBAT_EVENTS.hit,
    holder: HOLDERS.attacker,
    apply: (effect, hit) => (hit.roll() < effect.chance ? boltOf(effect, hit, 'electric') : []),
  },
  link: {
    on: COMBAT_EVENTS.hit,
    holder: HOLDERS.attacker,
    apply: (effect, hit) => boltOf({ ...effect, targets: NEAREST }, hit, 'fairy'),
  },
  discharge: {
    on: COMBAT_EVENTS.hit,
    holder: HOLDERS.attacker,
    apply(effect, { attacker, target }) {
      const { radius, delayMs } = effect;
      const amount = healthPortion(effect, attacker);
      const blast = { attackerId: attacker.id, centerId: target.id, radius, amount };
      return everyNth(effect, attacker, [{ kind: 'blast', delayMs, type: 'electric', ...blast }]);
    },
  },
  tide: {
    on: COMBAT_EVENTS.hit,
    holder: HOLDERS.attacker,
    apply(effect, { attacker }) {
      const { radius, speed, durationMs, delayMs } = effect;
      const amount = healthPortion(effect, attacker);
      const center = { attackerId: attacker.id, centerId: attacker.id, radius };
      return everyNth(effect, attacker, [
        { kind: 'blast', delayMs, type: 'water', amount, ...center },
        { kind: 'repel', holderId: attacker.id, radius, speed, durationMs },
      ]);
    },
  },
  meteor: {
    on: COMBAT_EVENTS.fire,
    holder: HOLDERS.attacker,
    apply(effect, { attacker }) {
      const { shots, radius, delayMs } = effect;
      const amount = healthPortion(effect, attacker);
      const strike = { kind: 'meteor', attackerId: attacker.id, radius, delayMs, amount };
      return everyNth({ ...effect, hits: shots }, attacker, [strike]);
    },
  },
  explodeOnKill: {
    on: COMBAT_EVENTS.kill,
    holder: HOLDERS.attacker,
    apply: ({ healthRatio, radius, delayMs }, { attacker, target }) => [
      {
        kind: 'blast',
        delayMs,
        type: 'fire',
        attackerId: attacker.id,
        centerId: target.id,
        radius,
        amount: Math.ceil(target.combatant.health.max * healthRatio),
      },
    ],
  },
  chainOnKill: {
    on: COMBAT_EVENTS.kill,
    holder: HOLDERS.attacker,
    apply: ({ healthRatio, targets, radius, delayMs }, { attacker, target }) => [
      {
        kind: 'chain',
        delayMs,
        attackerId: attacker.id,
        fromId: target.id,
        targets,
        radius,
        amount: Math.ceil(target.combatant.health.max * healthRatio),
        attack: { type: 'electric' },
      },
    ],
  },
  poolOnKill: {
    on: COMBAT_EVENTS.kill,
    holder: HOLDERS.attacker,
    apply: ({ type, power, radius, tickMs, durationMs }, { attacker, target }) => [
      {
        kind: 'pool',
        type,
        attackerId: attacker.id,
        centerId: target.id,
        spec: { power, radius, tickMs, durationMs },
      },
    ],
  },
  shockwave: {
    on: COMBAT_EVENTS.hurt,
    holder: HOLDERS.target,
    when: isEnemyHit,
    apply: ({ radius, speed, durationMs }, { target }) => [
      { kind: 'repel', holderId: target.id, radius, speed, durationMs },
    ],
  },
});
