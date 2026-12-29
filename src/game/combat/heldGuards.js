import {
  dropMinimumHealth,
  isBarelyStanding,
  protectCombatant,
  retreatCombatant,
} from '../../core/combat/combatant.js';
import { FEEDBACK_COLORS } from '../ui/theme.js';

export function createHeldGuards({ effects, now, roll }) {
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
    return held.has('barrier') && held.wake(held.find('barrier'), now());
  }

  return {
    blocks(target) {
      const { held, combatant } = target;
      if (!held) return false;
      if (!dodges(held) && !spendsShield(held) && !spendsBarrier(held)) return false;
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
