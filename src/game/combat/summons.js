import { findPoint, randomAngle } from '../../core/combat/boss/arena.js';
import { distanceBetween, pointAt } from '../../core/combat/geometry.js';
import { pickOne } from '../../core/random/pick.js';
import { shapeSound } from '../audio/soundEvents.js';
import { feetOf } from '../rooms/navigator.js';
import { createEnemyGroup, spawnEnemy } from './roomSpawns.js';

const SUMMON_SOUND = shapeSound('fissure');
const CHARGE_ANIMATION = 'charge';
const SUMMON_TRAITS = Object.freeze({ isSummon: true });

export function createSummons(scene, context) {
  const { summoners, rules, spawnContext, squad, terrain, effects, audio, roll, now } = context;
  const group = createEnemyGroup(scene, spawnContext, squad.fighter);
  summoners.forEach(({ fighter }) => scene.physics.add.collider(group, fighter.actor));
  let turnOrder = summoners.filter(({ pool }) => pool.length > 0);
  let summoned = [];
  let untilNextMs = rules.firstDelayMs;

  function spotNear({ actor }) {
    const from = feetOf(actor);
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

  function spawnAt(feet, { pool, level }) {
    const position = { x: feet.x, y: feet.y - spawnContext.balance.actor.feet.belowCenter };
    const minion = spawnEnemy(
      scene,
      spawnContext,
      { position, level, pokemon: pickOne(pool, roll), traits: SUMMON_TRAITS },
      squad.fighter,
    );
    group.add(minion.actor);
    return minion;
  }

  function living() {
    return summoned.filter((fighter) => fighter.alive);
  }

  function summonBeside(summoner) {
    const { fighter, color } = summoner;
    const alive = living();
    const size = Math.max(0, Math.min(rules.count, rules.maxAlive - alive.length));
    const spots = Array.from({ length: size }, () => spotNear(fighter)).filter(Boolean);
    if (spots.length === 0) return;
    const minions = spots.map((spot) => spawnAt(spot, summoner));
    summoned = [...alive, ...minions];
    fighter.actor.performOnce(CHARGE_ANIMATION, now());
    minions.forEach((minion) => effects.reward(minion.actor, color));
    audio.play(SUMMON_SOUND);
  }

  function update(delta) {
    const summoner = turnOrder.find(({ fighter }) => fighter.alive && !fighter.shielded);
    if (!summoner) return;
    untilNextMs -= delta;
    if (untilNextMs > 0) return;
    untilNextMs = rules.intervalMs * summoner.intervalMultiplier;
    turnOrder = [...turnOrder.filter((other) => other !== summoner), summoner];
    summonBeside(summoner);
  }

  function dismiss() {
    for (const minion of living()) {
      spawnContext.fighters.remove(minion);
      effects.puff(minion.actor, { color: summoners[0].color });
      minion.actor.defeat();
      minion.overhead.hide();
    }
    summoned = [];
  }

  return { update, dismiss };
}
