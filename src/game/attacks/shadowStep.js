import { clampToRange, distanceBetween, isInSector, pointAt } from '../../core/combat/geometry.js';
import { angleBetween } from '../../core/movement/direction.js';
import { drawSwipe } from './drawing.js';
import { positionOf, sectorToward, strikeFoesWhere, styleFor } from './targeting.js';

const ARRIVAL_RATIO = 0.6;

function arrivalPoint(from, aim, { range, settings }) {
  const target = clampToRange(from, aim, range);
  const distance = distanceBetween(from, target) - settings.slashRange * ARRIVAL_RATIO;
  return pointAt(from, angleBetween(from, target), Math.max(0, distance));
}

export function createShadowStepShape(kit) {
  function step(fighter, attack, aim) {
    const from = positionOf(fighter);
    const color = kit.colorOf(attack.type);
    const landing = kit.terrain.landingSpot(fighter.actor, arrivalPoint(from, aim, attack));
    kit.effects.puff(from, { color });
    fighter.actor.teleport(landing);
    kit.effects.flash(landing, { color, radius: kit.effectRules.flash.radius });
  }

  return {
    animation: 'attack',
    perform(fighter, attack, aim) {
      const target = { x: aim.x, y: aim.y };
      step(fighter, attack, target);
      const { slashRange, arcDegrees } = attack.settings;
      const swipe = sectorToward(fighter, target, { range: slashRange, degrees: arcDegrees });
      strikeFoesWhere(
        kit,
        { fighter, attack },
        { contains: (point) => isInSector(swipe, point, kit.hurtRadius) },
      );
      const style = styleFor(kit, attack, kit.visuals.flashAlpha);
      kit.flashes.show((graphics) => drawSwipe(graphics, swipe, style), kit.visuals.flashMs);
    },
  };
}
