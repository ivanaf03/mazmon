import { distanceBetween } from '../../core/combat/geometry.js';
import { createCasts } from './casts.js';
import { drawCircle } from './drawing.js';
import { canReach, positionOf, styleFor } from './targeting.js';

const NO_GAP = 0;

function frontOf({ attack, elapsedMs }) {
  return attack.range * Math.min(1, elapsedMs / attack.settings.durationMs);
}

export function createWaveShape(kit) {
  function strikeReached(cast, front) {
    const { fighter, attack, center, hitIds } = cast;
    for (const foe of kit.foesOf(fighter)) {
      if (hitIds.has(foe.id) || distanceBetween(center, foe.actor) > front + kit.hurtRadius)
        continue;
      if (!canReach(kit, center, foe, attack)) continue;
      hitIds.add(foe.id);
      kit.strike(fighter, foe, attack, center);
    }
  }

  const casts = createCasts(kit, {
    advance(cast) {
      const front = frontOf(cast);
      strikeReached(cast, front);
      if (cast.attack.settings.erasesShots) kit.eraseShots(cast.fighter, cast.center, front);
      return cast.elapsedMs < cast.attack.settings.durationMs;
    },
    draw(graphics, cast) {
      const style = styleFor(kit, cast.attack, kit.visuals.zoneAlpha);
      drawCircle(graphics, cast.center, frontOf(cast), style);
      cast.ride.moveTo(frontOf(cast));
    },
    finish: ({ ride }) => ride.release(),
  });

  return {
    animation: 'shoot',
    perform(fighter, attack) {
      if (casts.isFull()) return;
      const center = positionOf(fighter);
      const ride = kit.motifs.ride(attack.type, { center, gapHalfAngle: NO_GAP });
      casts.start({ fighter, attack, center, ride, hitIds: new Set() });
    },
    update: casts.update,
    clearFrom: casts.clearFrom,
  };
}
