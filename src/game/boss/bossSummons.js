import { findPoint, randomAngle } from '../../core/combat/boss/arena.js';
import { distanceBetween, pointAt } from '../../core/combat/geometry.js';
import { pickOne } from '../../core/random/pick.js';
import { shapeSound } from '../audio/soundEvents.js';
import { connectEnemies, enemySpec } from '../combat/roomSpawns.js';
import { spawnFighter } from '../combat/spawn.js';
import { feetOf } from '../rooms/navigator.js';

const SUMMON_SOUND = shapeSound('fissure');
const CHARGE_ANIMATION = 'charge';
const UNSCALED = 1;

export function createBossSummons(scene, context) {
  const { boss, pool, spawnContext, squad, terrain, effects, audio, color, roll, now } = context;
  const rules = spawnContext.balance.boss.summons;
  const group = connectEnemies(scene, spawnContext, { enemies: [], player: squad.fighter });
  scene.physics.add.collider(group, boss.actor);
  let summoned = [];
  let sinceMs = 0;

  function spotNearBoss() {
    const from = feetOf(boss.actor);
    const player = feetOf(squad.fighter.actor);
    return findPoint({
      attempts: rules.attempts,
      propose: () => pointAt(from, randomAngle(roll), rules.distance),
      isValid: (point) =>
        distanceBetween(point, player) >= rules.playerDistance &&
        terrain.hasWalkingLine(from, point),
      fallback: null,
    });
  }

  function spawnAt(feet) {
    const position = { x: feet.x, y: feet.y - spawnContext.balance.actor.feet.belowCenter };
    const entry = { pokemon: pickOne(pool, roll), healthMultiplier: UNSCALED };
    const spec = enemySpec(spawnContext, { position, entry }, squad.fighter);
    const minion = spawnFighter(scene, spec, { ...spawnContext, hazard: spawnContext.room.hazard });
    minion.actor.setCollideWorldBounds(true);
    group.add(minion.actor);
    return minion;
  }

  function summon() {
    const feet = spotNearBoss();
    if (!feet) return;
    const minion = spawnAt(feet);
    summoned = [...summoned.filter((fighter) => fighter.alive), minion];
    boss.actor.performOnce(CHARGE_ANIMATION, now());
    effects.reward(minion.actor, color);
    audio.play(SUMMON_SOUND);
  }

  function living() {
    return summoned.filter((fighter) => fighter.alive);
  }

  function update(delta) {
    if (pool.length === 0) return;
    sinceMs += delta;
    if (sinceMs < rules.intervalMs) return;
    sinceMs = 0;
    if (living().length < rules.maxAlive) summon();
  }

  function dismiss() {
    for (const minion of living()) {
      spawnContext.fighters.remove(minion);
      effects.puff(minion.actor, { color });
      minion.actor.defeat();
      minion.icons.hide();
      minion.healthBar.hide();
    }
    summoned = [];
  }

  return { update, dismiss };
}
