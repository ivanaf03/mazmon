import { clampToRange, isInCircle } from '../../core/combat/geometry.js';
import { drawCircle } from './drawing.js';
import { positionOf, strikeFoesWhere, styleFor } from './targeting.js';

const CENTERS = {
  self: (fighter) => positionOf(fighter),
  target: (fighter, attack, aim) => clampToRange(positionOf(fighter), aim, attack.range),
};

function centerOf(fighter, attack, aim) {
  return CENTERS[attack.settings.origin](fighter, attack, aim);
}

export function createAreaShape(kit) {
  return {
    animation: 'shoot',
    perform(fighter, attack, aim) {
      const center = centerOf(fighter, attack, aim);
      const { radius, zone } = attack.settings;
      strikeFoesWhere(
        kit,
        { fighter, attack },
        { contains: (point) => isInCircle(center, radius, point, kit.hurtRadius), from: center },
      );
      const style = styleFor(kit, attack, kit.visuals.flashAlpha);
      kit.flashes.show(
        (graphics) => drawCircle(graphics, center, radius, style),
        kit.visuals.flashMs,
      );
      if (zone) kit.zones.spawn(fighter, attack, center);
    },
    outline(graphics, fighter, attack, aim, style) {
      drawCircle(graphics, centerOf(fighter, attack, aim), attack.settings.radius, style);
    },
  };
}
