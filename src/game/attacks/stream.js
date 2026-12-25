import { angleBetween } from '../../core/movement/direction.js';
import { drawAimLine } from './drawing.js';
import { positionOf } from './targeting.js';

const STRAIGHT_FLIGHT = { pierce: 0, homingTurnRate: 0 };

function dropletSettings(attack) {
  const { speed, radius } = attack.settings;
  return { ...STRAIGHT_FLIGHT, speed, radius };
}

function emitDue(droplets, emission) {
  const { fighter, attack } = emission;
  const { droplets: total, durationMs } = attack.settings;
  const intervalMs = durationMs / total;
  while (emission.emitted < total && emission.elapsedMs >= emission.emitted * intervalMs) {
    if (!fighter.alive) break;
    droplets.launch(fighter, attack, angleBetween(fighter.actor, fighter.aim), emission.settings);
    emission.emitted += 1;
  }
  emission.active = fighter.alive && emission.emitted < total;
}

export function createStreamShape(kit) {
  const droplets = kit.createProjectiles(kit.visuals.pools.droplets);
  const emissions = Array.from({ length: kit.visuals.pools.streams }, () => ({ active: false }));

  return {
    animation: 'shoot',
    perform(fighter, attack) {
      const emission = emissions.find((candidate) => !candidate.active);
      if (!emission) return;
      const settings = dropletSettings(attack);
      Object.assign(emission, {
        active: true,
        fighter,
        attack,
        settings,
        emitted: 0,
        elapsedMs: 0,
      });
      emitDue(droplets, emission);
    },
    outline(graphics, fighter, attack, aim, style) {
      const origin = positionOf(fighter);
      drawAimLine(
        graphics,
        origin,
        { angle: angleBetween(origin, aim), length: attack.range },
        style,
      );
    },
    update(delta) {
      for (const emission of emissions) {
        if (!emission.active) continue;
        emission.elapsedMs += delta;
        emitDue(droplets, emission);
      }
      droplets.update(delta);
    },
    clearFrom(fighter) {
      emissions
        .filter((emission) => emission.fighter === fighter)
        .forEach((emission) => {
          emission.active = false;
        });
      droplets.releaseFrom(fighter);
    },
  };
}
