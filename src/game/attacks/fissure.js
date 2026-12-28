import { circleArea } from '../../core/combat/boss/areas.js';
import { distanceBetween, isInCircle, pointAt } from '../../core/combat/geometry.js';
import { angleBetween } from '../../core/movement/direction.js';
import { createCasts } from './casts.js';
import { drawCircle } from './drawing.js';
import { positionOf, strikeFoesWhere, styleFor } from './targeting.js';

export function createFissureShape(kit) {
  function erupt({ fighter, attack, from, angle }, index) {
    const { radius, spacing } = attack.settings;
    const center = pointAt(from, angle, spacing * (index + 1));
    strikeFoesWhere(
      kit,
      { fighter, attack },
      { contains: (point) => isInCircle(center, radius, point, kit.hurtRadius), from: center },
    );
    const style = styleFor(kit, attack, kit.visuals.zoneAlpha);
    kit.flashes.show(
      (graphics) => drawCircle(graphics, center, radius, style),
      kit.visuals.flashMs,
    );
    kit.motifs.burst(attack.type, circleArea(center, radius));
    kit.effects.hit(center, style.color);
  }

  const casts = createCasts(kit, {
    advance(cast) {
      const { stepMs } = cast.attack.settings;
      while (cast.erupted < cast.total && cast.elapsedMs >= cast.erupted * stepMs) {
        erupt(cast, cast.erupted);
        cast.erupted += 1;
      }
      return cast.erupted < cast.total;
    },
    draw: () => {},
  });

  return {
    animation: 'attack',
    perform(fighter, attack, aim) {
      const from = positionOf(fighter);
      const angle = angleBetween(from, aim);
      const fullEnd = pointAt(from, angle, attack.range);
      const end = kit.terrain.clipLine(from, fullEnd, attack.obstacles);
      const total = Math.ceil(distanceBetween(from, end) / attack.settings.spacing);
      casts.start({ fighter, attack, from, angle, total, erupted: 0 });
    },
    update: casts.update,
    clearFrom: casts.clearFrom,
  };
}
