import { createAttackTurns } from '../../core/combat/attackTurns.js';
import { isStunned, speedMultiplierOf } from '../../core/combat/effects/statuses.js';
import { fighterEffects, speedMultiplier } from '../../core/combat/held/heldEffects.js';
import { distanceBetween } from '../../core/combat/geometry.js';

function speedOf(fighter) {
  const { speed, statuses } = fighter.combatant;
  if (fighter.warning || isStunned(statuses)) return 0;
  return speed * speedMultiplierOf(statuses) * speedMultiplier(fighterEffects(fighter));
}

const BARRIER_MARK = Object.freeze({ barrier: true });

function shownCombatant({ combatant, held }, now) {
  if (!held?.hasBarrier(now)) return combatant;
  return { ...combatant, statuses: { ...combatant.statuses, ...BARRIER_MARK } };
}

export function createFighterDriver({ controller, clock, enemyRules, leader }) {
  const turns = createAttackTurns(enemyRules.turns);
  let awakeAt = null;
  const isAwake = () => awakeAt !== null && clock.now() >= awakeAt;

  function contenderOf(fighter) {
    return {
      id: fighter.id,
      distance: distanceBetween(fighter.actor, leader().actor),
      isBusy: Boolean(fighter.warning),
    };
  }

  function shareTurns(fighters, now) {
    const contenders = isAwake() ? fighters.filter(({ alive, warns }) => alive && warns) : [];
    turns.update(contenders.map(contenderOf), now);
  }

  function mayAttack(fighter) {
    return !fighter.warns || turns.has(fighter.id);
  }

  function attack(fighter, { attacks, aim }, now) {
    const wasWarning = Boolean(fighter.warning);
    attacks.forEach((wanted, slotIndex) => {
      if (wanted && mayAttack(fighter)) controller.request(fighter, slotIndex, aim, now);
    });
    controller.update(fighter, aim, now);
    if (wasWarning && !fighter.warning) turns.finish(fighter.id, now, fighter.restMs);
  }

  function drive(fighter, { now, delta }) {
    fighter.actor.charging = mayAttack(fighter);
    const intent = fighter.actor.act(now, speedOf(fighter), delta);
    if (fighter.aimsLive) fighter.aim = intent.aim;
    attack(fighter, intent, now);
    if (!fighter.alive) return;
    const shown = shownCombatant(fighter, now);
    fighter.overhead.update(fighter.actor, shown, leader().combatant.level);
  }

  return {
    isAwake,
    wake() {
      awakeAt ??= clock.now() + enemyRules.wakeMs;
    },
    update(fighters, delta) {
      const now = clock.now();
      shareTurns(fighters, now);
      for (const fighter of fighters) {
        if (fighter.alive) drive(fighter, { now, delta });
      }
    },
  };
}
