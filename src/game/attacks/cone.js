import { isInSector } from '../../core/combat/geometry.js';
import { drawSector } from './drawing.js';
import { sectorToward, strikeFoesWhere, styleFor } from './targeting.js';

function coneOf(fighter, attack, aim) {
  return sectorToward(fighter, aim, { range: attack.range, degrees: attack.settings.angleDegrees });
}

export function createConeShape(kit) {
  return {
    animation: 'shoot',
    perform(fighter, attack, aim) {
      const cone = coneOf(fighter, attack, aim);
      strikeFoesWhere(
        kit,
        { fighter, attack },
        { contains: (point) => isInSector(cone, point, kit.hurtRadius) },
      );
      const style = styleFor(kit, attack, kit.visuals.flashAlpha);
      kit.flashes.show((graphics) => drawSector(graphics, cone, style), kit.visuals.flashMs);
    },
    outline(graphics, fighter, attack, aim, style) {
      drawSector(graphics, coneOf(fighter, attack, aim), style);
    },
  };
}
