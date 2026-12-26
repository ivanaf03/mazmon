import { randomPointIn } from '../../core/combat/boss/arena.js';
import { attackFit, bestStand } from '../../core/combat/boss/tactics.js';
import { distanceBetween } from '../../core/combat/geometry.js';
import { feetOf } from '../rooms/navigator.js';

export function createBossStance(context, { live, field }) {
  const { boss, fighters, terrain, pokedex, roll } = context;
  const { roam, tactics, move } = context.balance.boss;
  const { behavior } = boss.actor;

  function partners() {
    return fighters
      .team(boss.team)
      .filter((fighter) => fighter.isBoss && fighter !== boss)
      .map(({ actor }) => ({ x: actor.x, y: actor.y }));
  }

  function takeStand(speedRatio) {
    const { player } = live();
    const from = feetOf(boss.actor);
    const points = Array.from({ length: roam.attempts }, () => randomPointIn(field, roll)).filter(
      (point) =>
        distanceBetween(point, player) >= roam.playerDistance &&
        terrain.hasWalkingLine(from, point, boss.actor.movementMode),
    );
    const situation = { player, partners: partners(), arena: field };
    behavior.roamTo(bestStand(points, situation, tactics) ?? null, speedRatio);
  }

  return {
    takeStand,
    keepMoving(speedRatio) {
      if (behavior.isSettled(boss.actor)) takeStand(speedRatio);
    },
    fitOf(entry) {
      const moveRange = pokedex.attackForType(entry.type).range * move.rangeMultiplier;
      return attackFit({ pattern: entry.pattern, moveRange }, live(), tactics);
    },
  };
}
