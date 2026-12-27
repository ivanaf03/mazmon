import { isStunned } from '../../core/combat/effects/statuses.js';
import { COMBAT_EVENTS } from '../../core/combat/events.js';
import { nextUse } from '../../core/combat/finisher.js';

const CHARGE_ANIMATION = 'charge';

export function createAttackController({ attacks, events, warningMs }) {
  function canAct(fighter) {
    return fighter.alive && !isStunned(fighter.combatant.statuses);
  }

  function startCooldown(fighter, { cooldownMs }, now) {
    fighter.slots.forEach((slot) => {
      slot.readyAt = now + cooldownMs;
    });
  }

  function fire(fighter, slot, aim, now) {
    const { attack, streak } = nextUse(slot, now);
    slot.streak = streak;
    startCooldown(fighter, slot, now);
    if (!fighter.aimsLive) fighter.aim = aim;
    attacks.perform(fighter, attack, aim);
    fighter.actor.performOnce(attacks.animationFor(attack), now);
    events.emit(COMBAT_EVENTS.fire, { attacker: fighter, attack });
  }

  function warn(fighter, slot, aim, now) {
    const lockedAim = { x: aim.x, y: aim.y };
    const durationMs = fighter.warningMs ?? warningMs;
    fighter.warning = { slot, aim: lockedAim, firesAt: now + durationMs };
    fighter.actor.performOnce(CHARGE_ANIMATION, now);
  }

  function request(fighter, slotIndex, aim, now) {
    const slot = fighter.slots[slotIndex];
    if (!slot || fighter.warning || !canAct(fighter) || now < slot.readyAt) return;
    if (!attacks.isAvailable(fighter, slot.attack)) return;
    if (fighter.warns) {
      warn(fighter, slot, aim, now);
      return;
    }
    fire(fighter, slot, aim, now);
  }

  function update(fighter, now) {
    const { warning } = fighter;
    if (!warning || now < warning.firesAt) return;
    fighter.warning = null;
    if (canAct(fighter)) fire(fighter, warning.slot, warning.aim, now);
  }

  return { request, update };
}
