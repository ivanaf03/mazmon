import { isStunned, speedMultiplierOf } from '../../core/combat/effects/statuses.js';

const ENEMY_TEAM = 'enemy';

function speedOf(fighter) {
  const { speed, statuses } = fighter.combatant;
  if (fighter.warning || isStunned(statuses)) return 0;
  return speed * speedMultiplierOf(statuses);
}

export function createFighterDriver({ controller, clock, wakeMs }) {
  let awakeAt = null;
  const isAwake = () => awakeAt !== null && clock.now() >= awakeAt;

  function drive(fighter, { now, delta }) {
    const intent = fighter.actor.act(now, speedOf(fighter), delta);
    if (fighter.aimsLive) fighter.aim = intent.aim;
    const resting = fighter.team === ENEMY_TEAM && !isAwake();
    intent.attacks.forEach((wanted, slotIndex) => {
      if (wanted && !resting) controller.request(fighter, slotIndex, intent.aim, now);
    });
    controller.update(fighter, now);
    if (!fighter.alive) return;
    fighter.icons.update(fighter.actor, fighter.combatant.statuses);
    fighter.healthBar.update(fighter.actor, fighter.combatant.health);
  }

  return {
    isAwake,
    wake() {
      awakeAt ??= clock.now() + wakeMs;
    },
    update(fighters, delta) {
      const now = clock.now();
      for (const fighter of fighters) {
        if (fighter.alive) drive(fighter, { now, delta });
      }
    },
  };
}
