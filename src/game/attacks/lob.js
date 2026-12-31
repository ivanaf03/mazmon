import { circleArea } from '../../core/combat/boss/areas.js';
import { clampToRange, isInCircle, pointAt } from '../../core/combat/geometry.js';
import { angleBetween } from '../../core/movement/direction.js';
import { createCasts } from './casts.js';
import { showProp } from './props.js';
import { positionOf, strikeFoesWhere } from './targeting.js';

const BOMB_RADIUS = 5;
const BOMB_ANGLE = 0;
const FULL_TURN = Math.PI * 2;

function clusterAround(center, angle, { count, spacing }) {
  return Array.from({ length: count }, (unused, index) =>
    pointAt(center, angle + (FULL_TURN * index) / count, spacing),
  );
}

function bombAt({ from, center, elapsedMs, flightMs, attack }) {
  const { arcHeight } = attack.settings;
  const progress = Math.min(1, elapsedMs / flightMs);
  return {
    x: from.x + (center.x - from.x) * progress,
    y: from.y + (center.y - from.y) * progress - Math.sin(progress * Math.PI) * arcHeight,
  };
}

export function createLobShape(kit) {
  function land({ fighter, attack, center }) {
    const { radius } = attack.settings;
    strikeFoesWhere(
      kit,
      { fighter, attack },
      { contains: (point) => isInCircle(center, radius, point, kit.hurtRadius), from: center },
    );
    const color = kit.colorOf(attack.type);
    kit.effects.flash(center, { color, radius: radius / 2 });
    kit.effects.burst(center, { color, count: kit.effectRules.defeat.count, distance: radius });
    const spec = { ...attack.settings.zone, radius };
    kit.zones.spawn({ fighter, attack, center, spec });
  }

  const casts = createCasts(kit, {
    advance(cast) {
      if (cast.elapsedMs < cast.flightMs) return true;
      land(cast);
      return false;
    },
    draw(graphics, cast) {
      const bomb = { type: cast.attack.type, radius: BOMB_RADIUS, angle: BOMB_ANGLE };
      showProp(kit, cast, { ...bombAt(cast), ...bomb });
    },
    finish: ({ mark }) => mark.release(),
  });

  return {
    animation: 'shoot',
    perform(fighter, attack, aim) {
      const from = positionOf(fighter);
      const { bombs, flightMs } = attack.settings;
      const target = clampToRange(from, aim, attack.range);
      clusterAround(target, angleBetween(from, aim), bombs).forEach((center, index) => {
        const landsAfterMs = flightMs + index * bombs.staggerMs;
        if (casts.isFull()) return;
        const area = circleArea(center, attack.settings.radius);
        const mark = kit.floor.warn(area, kit.lookOf(attack), landsAfterMs);
        casts.start({ fighter, attack, from, center, mark, flightMs: landsAfterMs });
      });
    },
    landingsAgainst: (team) =>
      casts
        .active()
        .filter((cast) => cast.fighter.team !== team)
        .map(({ center, attack }) => ({ center, radius: attack.settings.radius })),
    update: casts.update,
    clearFrom: casts.clearFrom,
  };
}
