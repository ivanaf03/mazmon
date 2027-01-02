import { angleBetween } from '../../core/movement/direction.js';
import { fanAngles } from '../attacks/fan.js';

const SINGLE_SHOT = { count: 1, spreadDegrees: 0 };

function positionOf({ actor }) {
  return { x: actor.x, y: actor.y };
}

function mirroredAim({ actor, aim }) {
  return { x: actor.x * 2 - aim.x, y: actor.y * 2 - aim.y };
}

export function launchFan(
  attacks,
  { fighter, attack, origin, angle, spread = SINGLE_SHOT, sparedIds = [] },
) {
  const launches = fanAngles(angle, spread).map((shotAngle) => ({
    angle: shotAngle,
    origin,
    sparedIds,
  }));
  attacks.shoot(fighter, attack, launches);
}

export function createShotOutcomes({ fighters, attacks }) {
  function livingAttacker(id) {
    const attacker = fighters.get(id);
    return attacker?.alive ? attacker : null;
  }

  return {
    shatter({ attackerId, targetId, attack, fan }) {
      const fighter = livingAttacker(attackerId);
      if (!fighter) return;
      const origin = positionOf(fighters.get(targetId));
      const angle = angleBetween(fighter.actor, origin);
      launchFan(attacks, { fighter, attack, origin, angle, spread: fan, sparedIds: [targetId] });
    },
    splice({ attackerId, attack, isMirrored }) {
      const fighter = livingAttacker(attackerId);
      if (!fighter) return;
      attacks.perform(fighter, attack, isMirrored ? mirroredAim(fighter) : fighter.aim);
    },
    slash({ attackerId, attack }) {
      const fighter = livingAttacker(attackerId);
      if (!fighter) return;
      const origin = positionOf(fighter);
      launchFan(attacks, { fighter, attack, origin, angle: angleBetween(origin, fighter.aim) });
    },
  };
}
