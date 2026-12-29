import { circleArea } from '../../core/combat/boss/areas.js';
import { distanceBetween } from '../../core/combat/geometry.js';
import { drawCircle } from '../attacks/drawing.js';
import { FEEDBACK_COLORS } from '../ui/theme.js';

const POOL_ATTACK = { id: 'heldPool', obstacles: 'pass' };

export function createAreaOutcomes(context, { applyStatus }) {
  const { fighters, combat, attacks, flashes, motifs, effects, colorOf, visuals, now } = context;

  function centerOf(id) {
    const { x, y } = fighters.get(id).actor;
    return { x, y };
  }

  function foesNear(fighter, center, radius) {
    return fighters.foesOf(fighter).filter(({ actor }) => distanceBetween(center, actor) <= radius);
  }

  function showRing(center, radius, color) {
    const style = { color, alpha: visuals.zoneAlpha, lineWidth: visuals.lineWidth };
    flashes.show((graphics) => drawCircle(graphics, center, radius, style), visuals.flashMs);
    effects.flash(center, { color, radius: radius / 2 });
  }

  return {
    blast({ attackerId, centerId, radius, amount, type }) {
      const attacker = fighters.get(attackerId);
      const center = centerOf(centerId);
      showRing(center, radius, colorOf(type));
      motifs.burst(type, circleArea(center, radius));
      foesNear(attacker, center, radius).forEach((foe) => combat.hurt(attacker, foe, amount));
    },
    pool({ attackerId, centerId, type, spec }) {
      const attack = { ...POOL_ATTACK, type };
      attacks.spill(fighters.get(attackerId), attack, { center: centerOf(centerId), spec });
    },
    repel({ holderId, radius, speed, durationMs }) {
      const center = centerOf(holderId);
      showRing(center, radius, FEEDBACK_COLORS.held);
      foesNear(fighters.get(holderId), center, radius).forEach((foe) => {
        if (foe.knockback) foe.actor.knockBack(center, { speed, durationMs }, now());
        applyStatus({ targetId: foe.id, effect: { id: 'stun', durationMs } });
      });
    },
    repeat({ attackerId, attack }) {
      const attacker = fighters.get(attackerId);
      if (!attacker.alive || !attacks.isAvailable(attacker, attack)) return;
      effects.status(attacker.actor, FEEDBACK_COLORS.held);
      attacks.perform(attacker, attack, attacker.aim);
    },
  };
}
