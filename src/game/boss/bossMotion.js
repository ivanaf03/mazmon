import { MOVEMENT_MODES } from '../../core/movement/movementMode.js';

export function createBossMotion({ boss, terrain, now }) {
  const { actor } = boss;
  const restingMode = actor.movementMode;
  let lungeMs = 0;

  function land() {
    if (lungeMs <= 0) return;
    lungeMs = 0;
    actor.setDashing(false);
    actor.setMovementMode(restingMode);
    terrain.settle(actor);
  }

  function teleport(destination) {
    land();
    actor.teleport(destination);
    terrain.settle(actor);
  }

  function lunge({ from, destination, dashMs }) {
    if (from) actor.teleport(from);
    actor.setMovementMode(MOVEMENT_MODES.phase);
    actor.setDashing(true);
    actor.lunge(destination, dashMs, now());
    lungeMs = dashMs;
  }

  function update(delta) {
    if (lungeMs <= 0) return;
    if (lungeMs > delta) lungeMs -= delta;
    else land();
  }

  return { teleport, lunge, update, stop: land };
}
