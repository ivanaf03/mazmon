import { distanceToSegment, pointAt } from '../../core/combat/geometry.js';
import { angleBetween } from '../../core/movement/direction.js';
import { drawBeam } from './drawing.js';
import { positionOf, strikeFoesWhere, styleFor } from './targeting.js';

function beamOf(fighter, attack, aim) {
  const start = positionOf(fighter);
  return { start, end: pointAt(start, angleBetween(start, aim), attack.range) };
}

export function createBeamShape(kit) {
  return {
    animation: 'shoot',
    perform(fighter, attack, aim) {
      const { start, end } = beamOf(fighter, attack, aim);
      const reach = attack.settings.width / 2 + kit.hurtRadius;
      strikeFoesWhere(kit, fighter, attack, (point) => distanceToSegment(point, start, end) <= reach);
      const style = { ...styleFor(kit, attack, kit.visuals.flashAlpha), width: attack.settings.width };
      kit.flashes.show((graphics) => drawBeam(graphics, start, end, style), kit.visuals.flashMs);
    },
    outline(graphics, fighter, attack, aim, style) {
      const { start, end } = beamOf(fighter, attack, aim);
      drawBeam(graphics, start, end, { ...style, width: attack.settings.width });
    },
  };
}
