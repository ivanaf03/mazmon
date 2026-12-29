import { clampToRange, isInCircle } from '../../core/combat/geometry.js';
import { createCasts } from './casts.js';
import { drawCircle } from './drawing.js';
import { showProp } from './props.js';
import { positionOf, strikeFoesWhere, styleFor } from './targeting.js';

const BOMB_RADIUS = 5;
const BOMB_ANGLE = 0;

function bombAt({ from, center, elapsedMs, attack }) {
  const { flightMs, arcHeight } = attack.settings;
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
    kit.zones.spawn({ fighter, attack, center, spec, draw: drawCircle, hasMotifs: true });
  }

  const casts = createCasts(kit, {
    advance(cast) {
      if (cast.elapsedMs < cast.attack.settings.flightMs) return true;
      land(cast);
      return false;
    },
    draw(graphics, cast) {
      const style = styleFor(kit, cast.attack, kit.visuals.zoneAlpha);
      drawCircle(graphics, cast.center, cast.attack.settings.radius, style);
      const bomb = { type: cast.attack.type, radius: BOMB_RADIUS, angle: BOMB_ANGLE };
      showProp(kit, cast, { ...bombAt(cast), ...bomb });
    },
  });

  return {
    animation: 'shoot',
    perform(fighter, attack, aim) {
      const from = positionOf(fighter);
      casts.start({ fighter, attack, from, center: clampToRange(from, aim, attack.range) });
    },
    countActive: (fighter, attack) =>
      casts.active().filter((cast) => cast.fighter === fighter && cast.attack.id === attack.id)
        .length + kit.zones.countActive(fighter, attack),
    landingsAgainst: (team) =>
      casts
        .active()
        .filter((cast) => cast.fighter.team !== team)
        .map(({ center, attack }) => ({ center, radius: attack.settings.radius })),
    update: casts.update,
    clearFrom: casts.clearFrom,
  };
}
