import {
  dropMinimumHealth,
  isBarelyStanding,
  protectCombatant,
} from '../../core/combat/combatant.js';
import { FEEDBACK_COLORS } from '../ui/theme.js';

export function createHeldGuards({ effects, now }) {
  function protect(target, durationMs) {
    target.combatant = protectCombatant(target.combatant, now() + durationMs);
    effects.status(target.actor, FEEDBACK_COLORS.held);
  }

  return {
    blocks(target) {
      if (!target.held?.has('shield')) return false;
      target.held.spend('shield');
      protect(target, target.combatant.invulnerabilityMs);
      return true;
    },
    endure(target) {
      if (target.immortal || !target.held?.has('endure')) return;
      if (!isBarelyStanding(target.combatant)) return;
      const { protectionMs } = target.held.effects.find(({ id }) => id === 'endure');
      target.held.spend('endure');
      target.combatant = dropMinimumHealth(target.combatant);
      protect(target, protectionMs);
    },
  };
}
