import { COMBAT_EVENTS } from '../events.js';
import { HOLDERS } from './holders.js';

const HELD_SHOT_ID = 'heldShot';
const SHOT_RULE = 'block';

export function heldShot({ type, power, impact = 1 }, { powerRatio = 1, speed, radius, range }) {
  return {
    id: HELD_SHOT_ID,
    type,
    shape: 'projectile',
    power: power * powerRatio,
    impact: impact * powerRatio,
    range,
    obstacles: SHOT_RULE,
    effects: [],
    isHeldShot: true,
    settings: { speed, radius, pierce: 0, spreadDegrees: 0, count: 1, homingTurnRate: 0 },
  };
}

const isOwnAttack = ({ attack }) => !attack.isHeldShot;

function weakerAttack(attack, powerRatio) {
  return {
    ...attack,
    power: attack.power * powerRatio,
    impact: attack.impact * powerRatio,
    isHeldShot: true,
  };
}

export const SHOT_HANDLERS = Object.freeze({
  splitOnHit: {
    on: COMBAT_EVENTS.hit,
    holder: HOLDERS.attacker,
    when: isOwnAttack,
    apply: ({ count, spreadDegrees, ...shot }, { attacker, target, attack }) => [
      {
        kind: 'shatter',
        attackerId: attacker.id,
        targetId: target.id,
        attack: heldShot(attack, shot),
        fan: { count, spreadDegrees },
      },
    ],
  },
  splice: {
    on: COMBAT_EVENTS.fire,
    holder: HOLDERS.attacker,
    when: isOwnAttack,
    apply({ powerRatio }, { attacker, attack }) {
      const other = attacker.slots
        .map((slot) => slot.attack)
        .find(({ type }) => type !== attack.type);
      return [
        {
          kind: 'splice',
          attackerId: attacker.id,
          attack: weakerAttack(other ?? attack, powerRatio),
          isMirrored: other === undefined,
        },
      ];
    },
  },
  slashOnFire: {
    on: COMBAT_EVENTS.fire,
    holder: HOLDERS.attacker,
    when: isOwnAttack,
    apply: (shot, { attacker, attack }) => [
      { kind: 'slash', attackerId: attacker.id, attack: heldShot(attack, shot) },
    ],
  },
});
