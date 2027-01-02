import { circleArea } from '../../core/combat/boss/areas.js';
import { distanceBetween } from '../../core/combat/geometry.js';
import { drawCircle } from '../attacks/drawing.js';
import { FEEDBACK_COLORS } from '../ui/theme.js';

const POOL_ATTACK = { id: 'heldPool', obstacles: 'pass' };
const METEOR_TYPE = 'psychic';

function sturdiestOf(foes) {
  return foes.reduce((sturdiest, foe) =>
    foe.combatant.health.current > sturdiest.combatant.health.current ? foe : sturdiest,
  );
}

export function createAreaOutcomes(context, { applyStatus }) {
  const { fighters, combat, attacks, flashes, floor, effects, colorOf, visuals, now } = context;
  const { schedule } = context;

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
    blast({ attackerId, centerId, center: point, radius, amount, type }) {
      const attacker = fighters.get(attackerId);
      const center = point ?? centerOf(centerId);
      floor.flash(circleArea(center, radius), { color: colorOf(type), type });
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
    meteor({ attackerId, radius, delayMs, amount }) {
      const foes = fighters.foesOf(fighters.get(attackerId));
      if (foes.length === 0) return;
      const center = centerOf(sturdiestOf(foes).id);
      const look = { color: colorOf(METEOR_TYPE), type: METEOR_TYPE };
      floor.warn(circleArea(center, radius), look, delayMs);
      schedule({ kind: 'blast', delayMs, attackerId, center, radius, amount, type: METEOR_TYPE });
    },
    repeat({ attackerId, attack }) {
      const attacker = fighters.get(attackerId);
      if (!attacker.alive) return;
      effects.status(attacker.actor, FEEDBACK_COLORS.held);
      attacks.perform(attacker, attack, attacker.aim);
    },
  };
}
