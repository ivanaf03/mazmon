import { chain } from '../effects/chain.js';
import { COMBAT_EVENTS } from '../events.js';
import { HOLDERS, healthPortion, isEnemyHit } from './holders.js';

const NEAREST = 1;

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
      const { id, hits, radius, delayMs } = effect;
      if (attacker.held.countOf(id) + 1 < hits)
        return [{ kind: 'tally', targetId: attacker.id, id }];
      const amount = healthPortion(effect, attacker);
      const blast = { attackerId: attacker.id, centerId: target.id, radius, amount };
      return [
        { kind: 'clearTally', targetId: attacker.id, id },
        { kind: 'blast', delayMs, type: 'electric', ...blast },
      ];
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
    apply: ({ power, radius, tickMs, durationMs }, { attacker, target }) => [
      {
        kind: 'pool',
        type: 'poison',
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
