import { distanceBetween, pointAt } from '../../core/combat/geometry.js';
import { angleBetween } from '../../core/movement/direction.js';
import { createCasts } from './casts.js';
import { drawDisc } from './drawing.js';
import { canReach, positionOf, styleFor } from './targeting.js';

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
    draw(graphics, { fighter, attack }) {
      const style = styleFor(kit, attack, kit.visuals.zoneAlpha);
      drawDisc(graphics, positionOf(fighter), attack.settings.radius, style);
    },
    finish: ({ actor }) => actor.setDashing(false),
  });

  return {
    animation: 'attack',
    perform(fighter, attack, aim) {
      const { actor } = fighter;
      const destination = destinationOf(positionOf(fighter), aim, attack);
      actor.lunge(destination, attack.settings.durationMs, kit.now());
      actor.setDashing(true);
      casts.start({ fighter, attack, actor, hitIds: new Set() });
    },
    update: casts.update,
    clearFrom: casts.clearFrom,
  };
}
