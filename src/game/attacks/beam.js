import { distanceToSegment, pointAt } from '../../core/combat/geometry.js';
import { angleBetween } from '../../core/movement/direction.js';
import { drawBeam } from './drawing.js';
import { positionOf, strikeFoesWhere, styleFor } from './targeting.js';

function beamOf(kit, fighter, attack, aim) {
  const start = positionOf(fighter);
  const fullEnd = pointAt(start, angleBetween(start, aim), attack.range);
  const { end, brokenTile } = kit.terrain.clipLine(start, fullEnd, attack.obstacles);
  return { start, end, brokenTile };
}

export function createBeamShape(kit) {
  return {
    animation: 'shoot',
    perform(fighter, attack, aim) {
      const { start, end, brokenTile } = beamOf(kit, fighter, attack, aim);
      const reach = attack.settings.width / 2 + kit.hurtRadius;
      strikeFoesWhere(
        kit,
        { fighter, attack },
        { contains: (point) => distanceToSegment(point, start, end) <= reach },
      );
      if (brokenTile) kit.terrain.breakAt(brokenTile);
      const style = {
        ...styleFor(kit, attack, kit.visuals.flashAlpha),
        width: attack.settings.width,
      };
      kit.flashes.show((graphics) => drawBeam(graphics, start, end, style), kit.visuals.flashMs);
    },
    outline(graphics, fighter, attack, aim, style) {
      const { start, end } = beamOf(kit, fighter, attack, aim);
      drawBeam(graphics, start, end, { ...style, width: attack.settings.width });
    },
  };
}
