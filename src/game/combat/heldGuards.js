import {
  dropMinimumHealth,
  isBarelyStanding,
  protectCombatant,
  retreatCombatant,
} from '../../core/combat/combatant.js';
import { heldShot } from '../../core/combat/held/heldShots.js';
import { angleBetween } from '../../core/movement/direction.js';
import { FEEDBACK_COLORS } from '../ui/theme.js';
import { launchFan } from './shotOutcomes.js';

const SHELL_TYPE = 'rock';
const FULL_CIRCLE = 360;
const FORWARD = 0;
const NO_SOURCE = Object.freeze({});

function positionOf({ actor }) {
  return { x: actor.x, y: actor.y };
}

export function createHeldGuards({ effects, now, roll, attacks, charmRules }) {
  function protect(target, durationMs) {
    target.combatant = protectCombatant(target.combatant, now() + durationMs);
    effects.status(target.actor, FEEDBACK_COLORS.held);
  }

  function dodges(held) {
    return held.has('dodge') && roll() < held.find('dodge').chance;
  }

  function spendsShield(held) {
    if (!held.has('shield')) return false;
    held.spend('shield');
    return true;
  }

  function spendsBarrier(held) {
    return wakes(held, 'barrier');
  }

  function wakes(held, id) {
    return held.has(id) && held.wake(held.find(id), now());
  }

  function breaksShell(target) {
    if (!wakes(target.held, 'crystalShell')) return false;
    const shell = target.held.find('crystalShell');
    launchFan(attacks, {
      fighter: target,
      attack: heldShot({ type: SHELL_TYPE, power: shell.power }, shell),
      origin: positionOf(target),
      angle: FORWARD,
      spread: { count: shell.shards, spreadDegrees: FULL_CIRCLE },
    });
    return true;
  }

  function reflects(target, { attacker, attack }) {
    if (!wakes(target.held, 'reflect')) return false;
    if (!attack || !attacker?.alive) return true;
    const { powerMultiplier } = target.held.find('reflect');
    const origin = positionOf(target);
    launchFan(attacks, {
      fighter: target,
      attack: heldShot(attack, { ...charmRules.reflectShot, powerRatio: powerMultiplier }),
      origin,
      angle: angleBetween(origin, attacker.actor),
    });
    return true;
  }

  return {
    blocks(target, source = NO_SOURCE) {
      const { held, combatant } = target;
      if (!held) return false;
      const isGuarded =
        dodges(held) ||
        spendsShield(held) ||
        spendsBarrier(held) ||
        breaksShell(target) ||
        reflects(target, source);
      if (!isGuarded) return false;
      protect(target, combatant.invulnerabilityMs);
      return true;
    },
    endure(target) {
      if (target.immortal || !target.held?.has('endure')) return;
      if (!isBarelyStanding(target.combatant)) return;
      const { protectionMs } = target.held.find('endure');
      target.held.spend('endure');
      target.combatant = dropMinimumHealth(target.combatant);
      protect(target, protectionMs);
    },
    retreats(target) {
      if (target.immortal || !target.held?.canEject()) return false;
      if (!isBarelyStanding(target.combatant)) return false;
      const { healthRatio } = target.held.find('eject');
      target.held.spend('eject');
      target.combatant = retreatCombatant(target.combatant, healthRatio);
      return true;
    },
  };
}
