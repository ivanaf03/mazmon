import { isInSector } from '../../core/combat/geometry.js';
import { drawSector, drawSwipe } from './drawing.js';
import { sectorToward, strikeFoesWhere, styleFor } from './targeting.js';

function swipeOf(fighter, attack, aim) {
  return sectorToward(fighter, aim, { range: attack.range, degrees: attack.settings.arcDegrees });
}

export function createMeleeShape(kit) {
  return {
    animation: 'attack',
    perform(fighter, attack, aim) {
      const swipe = swipeOf(fighter, attack, aim);
      strikeFoesWhere(
        kit,
        { fighter, attack },
        { contains: (point) => isInSector(swipe, point, kit.hurtRadius) },
      );
      const style = styleFor(kit, attack, kit.visuals.flashAlpha);
      kit.flashes.show((graphics) => drawSwipe(graphics, swipe, style), kit.visuals.flashMs);
    },
    outline(graphics, fighter, attack, aim, style) {
      drawSector(graphics, swipeOf(fighter, attack, aim), style);
    },
  };
}
