import { AREA_KINDS } from '../../core/combat/boss/areas.js';
import { distanceBetween } from '../../core/combat/geometry.js';
import { createCasts } from './casts.js';
import { canReach, positionOf } from './targeting.js';

const MS_PER_SECOND = 1000;

function frontOf({ attack, elapsedMs }) {
  return attack.range * Math.min(1, elapsedMs / attack.settings.durationMs);
}

function ringAround(center, range) {
  return {
    kind: AREA_KINDS.ring,
    center,
    innerRadius: 0,
    outerRadius: range,
    gapAngle: 0,
    gapHalfAngle: 0,
  };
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
    draw() {},
    finish: ({ mark }) => mark.release(),
  });

  return {
    animation: 'shoot',
    perform(fighter, attack) {
      if (casts.isFull()) return;
      const center = positionOf(fighter);
      const { durationMs } = attack.settings;
      const motion = {
        speed: (attack.range * MS_PER_SECOND) / durationMs,
        thickness: kit.visuals.waveThickness,
      };
      const ring = ringAround(center, attack.range);
      const mark = kit.floor.wave(ring, kit.lookOf(attack), { motion, durationMs });
      casts.start({ fighter, attack, center, mark, hitIds: new Set() });
    },
    update: casts.update,
    clearFrom: casts.clearFrom,
  };
}
