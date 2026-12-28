import { circleArea } from '../../core/combat/boss/areas.js';
import { distanceBetween, pointAt } from '../../core/combat/geometry.js';
import { angleBetween } from '../../core/movement/direction.js';
import { createCasts } from './casts.js';
import { drawDisc } from './drawing.js';
import { showProp } from './props.js';
import { canReach, positionOf, styleFor } from './targeting.js';

const FIST = { radius: 8, lead: 10 };

function destinationOf(from, aim, { range, settings }) {
  const distance = Math.min(range, distanceBetween(from, aim) + settings.radius);
  return pointAt(from, angleBetween(from, aim), distance);
}

export function createDashShape(kit) {
  function strikeWithin({ fighter, attack, hitIds }, radius) {
    const position = positionOf(fighter);
    const reach = radius + kit.hurtRadius;
    for (const foe of kit.foesOf(fighter)) {
      if (hitIds.has(foe.id) || distanceBetween(position, foe.actor) > reach) continue;
      if (!canReach(kit, position, foe, attack)) continue;
      hitIds.add(foe.id);
      kit.strike(fighter, foe, attack, position);
    }
  }

  function slam(cast) {
    const { slamRadius } = cast.attack.settings;
    if (slamRadius === undefined) return;
    const center = positionOf(cast.fighter);
    const color = kit.colorOf(cast.attack.type);
    kit.effects.flash(center, { color, radius: slamRadius / 2 });
    kit.motifs.burst(cast.attack.type, circleArea(center, slamRadius));
    kit.effects.burst(center, {
      color,
      count: kit.effectRules.defeat.count,
      distance: slamRadius,
    });
    strikeWithin(cast, slamRadius);
  }

  const casts = createCasts(kit, {
    advance(cast) {
      strikeWithin(cast, cast.attack.settings.radius);
      kit.effects.trail(positionOf(cast.fighter), kit.colorOf(cast.attack.type));
      if (cast.elapsedMs < cast.attack.settings.durationMs) return true;
      slam(cast);
      return false;
    },
    draw(graphics, cast) {
      const { fighter, attack, angle } = cast;
      const position = positionOf(fighter);
      const style = styleFor(kit, attack, kit.visuals.zoneAlpha);
      drawDisc(graphics, position, attack.settings.radius, style);
      const { x, y } = pointAt(position, angle, FIST.lead);
      showProp(kit, cast, { x, y, type: attack.type, radius: FIST.radius, angle });
    },
    finish: ({ actor }) => actor.setDashing(false),
  });

  return {
    animation: 'attack',
    perform(fighter, attack, aim) {
      const { actor } = fighter;
      const from = positionOf(fighter);
      const destination = destinationOf(from, aim, attack);
      const angle = angleBetween(from, aim);
      actor.lunge(destination, attack.settings.durationMs, kit.now());
      actor.setDashing(true);
      casts.start({ fighter, attack, actor, angle, hitIds: new Set() });
    },
    update: casts.update,
    clearFrom: casts.clearFrom,
  };
}
