import { findPoint, randomAngle } from '../../core/combat/boss/arena.js';
import { distanceBetween, pointAt } from '../../core/combat/geometry.js';
import { pickOne } from '../../core/random/pick.js';
import { shapeSound } from '../audio/soundEvents.js';
import { connectEnemies, enemySpec } from '../combat/roomSpawns.js';
import { spawnFighter } from '../combat/spawn.js';
import { feetOf } from '../rooms/navigator.js';

const SUMMON_SOUND = shapeSound('fissure');
const CHARGE_ANIMATION = 'charge';

export function createBossSummons(scene, context) {
  const { boss, pool, spawnContext, squad, terrain, effects, audio, color, roll, now } = context;
  const rules = spawnContext.balance.boss.summons;
  const intervalMs = rules.intervalMs * context.intervalMultiplier;
  const group = connectEnemies(scene, spawnContext, { enemies: [], player: squad.fighter });
  scene.physics.add.collider(group, boss.actor);
  let summoned = [];
  let untilNextMs = rules.firstDelayMs;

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
    const entry = { pokemon: pickOne(pool, roll), healthMultiplier: rules.healthMultiplier };
    const spec = {
      ...enemySpec(spawnContext, { position, entry }, squad.fighter),
      cooldownMultiplier: rules.cooldownMultiplier,
    };
    const minion = spawnFighter(scene, spec, { ...spawnContext, hazard: spawnContext.room.hazard });
    minion.actor.setCollideWorldBounds(true);
    group.add(minion.actor);
    return minion;
  }

  function living() {
    return summoned.filter((fighter) => fighter.alive);
  }

  function summonGroup() {
    const alive = living();
    const size = Math.min(rules.count, rules.maxAlive - alive.length);
    const spots = Array.from({ length: size }, spotNearBoss).filter(Boolean);
    if (spots.length === 0) return;
    const minions = spots.map(spawnAt);
    summoned = [...alive, ...minions];
    boss.actor.performOnce(CHARGE_ANIMATION, now());
    minions.forEach((minion) => effects.reward(minion.actor, color));
    audio.play(SUMMON_SOUND);
  }

  function update(delta) {
    if (pool.length === 0) return;
    untilNextMs -= delta;
    if (untilNextMs > 0) return;
    untilNextMs = intervalMs;
    summonGroup();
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
