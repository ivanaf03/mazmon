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
  function strikeOnPath(cast) {
    const { fighter, attack, hitIds } = cast;
    const position = positionOf(fighter);
    const reach = attack.settings.radius + kit.hurtRadius;
    for (const foe of kit.foesOf(fighter)) {
      if (hitIds.has(foe.id) || distanceBetween(position, foe.actor) > reach) continue;
      if (!canReach(kit, position, foe, attack)) continue;
      hitIds.add(foe.id);
      kit.strike(fighter, foe, attack, position);
    }
  }

  const casts = createCasts(kit, {
    advance(cast) {
      strikeOnPath(cast);
      kit.effects.trail(positionOf(cast.fighter), kit.colorOf(cast.attack.type));
      return cast.elapsedMs < cast.attack.settings.durationMs;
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
