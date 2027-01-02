import { isStunned } from '../../core/combat/effects/statuses.js';
import { COMBAT_EVENTS } from '../../core/combat/events.js';
import { comboOf, performanceMs } from '../../core/combat/combo.js';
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

  function fire(fighter, { slot, chosen = slot.attack, aim }, now) {
    const { attack, streak } = nextUse({ attack: chosen, streak: slot.streak }, now);
    slot.streak = streak;
    startCooldown(fighter, slot, now);
    if (!fighter.aimsLive) fighter.aim = aim;
    events.emit(COMBAT_EVENTS.fire, { attacker: fighter, attack });
    attacks.perform(fighter, attack, aim);
    fighter.actor.performOnce(attacks.animationFor(attack), now);
  }

  function lockAim(fighter, aim, now) {
    fighter.warning.aim = { x: aim.x, y: aim.y };
    fighter.actor.performOnce(CHARGE_ANIMATION, now);
  }

  function warn(fighter, slot, aim, now) {
    const { opening, followUps } = comboOf(slot);
    const firesAt = now + (slot.warningMs ?? warningMs);
    fighter.warning = { slot, chosen: opening, followUps, firesAt };
    lockAim(fighter, aim, now);
  }

  function follow(fighter, { slot, chosen, followUps }, now) {
    const [next, ...rest] = followUps;
    if (!next) return;
    const locksAt = now + performanceMs(chosen);
    const firesAt = locksAt + next.gapMs;
    fighter.warning = { slot, chosen: next.attack, followUps: rest, locksAt, firesAt };
  }

  function request(fighter, slotIndex, aim, now) {
    const slot = fighter.slots[slotIndex];
    if (!slot || fighter.warning || !canAct(fighter) || now < slot.readyAt) return;
    if (fighter.warns) {
      warn(fighter, slot, aim, now);
      return;
    }
    fire(fighter, { slot, aim }, now);
  }

  function update(fighter, aim, now) {
    const { warning } = fighter;
    if (!warning) return;
    if (!warning.aim && now >= warning.locksAt) lockAim(fighter, aim, now);
    if (now < warning.firesAt) return;
    fighter.warning = null;
    if (!canAct(fighter)) return;
    fire(fighter, warning, now);
    follow(fighter, warning, now);
  }

  return { request, update };
}
