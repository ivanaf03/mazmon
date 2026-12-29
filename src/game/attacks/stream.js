import Phaser from 'phaser';
import { angleBetween } from '../../core/movement/direction.js';

const CENTERED = 0.5;

function dropletAngle(kit, { fighter, attack }) {
  const spread = Phaser.Math.DegToRad(attack.settings.spreadDegrees);
  return angleBetween(fighter.actor, fighter.aim) + (kit.roll() - CENTERED) * spread;
}

function emitDue(kit, droplets, emission) {
  const { fighter, attack } = emission;
  const { droplets: total, durationMs } = attack.settings;
  const intervalMs = durationMs / total;
  while (emission.emitted < total && emission.elapsedMs >= emission.emitted * intervalMs) {
    if (!fighter.alive) break;
    if (kit.isSmothered(fighter)) kit.fizzle(fighter, attack);
    else
      droplets.launch(fighter, attack, {
        angle: dropletAngle(kit, emission),
        canHome: emission.emitted === 0,
      });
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
      Object.assign(emission, {
        active: true,
        fighter,
        attack,
        emitted: 0,
        elapsedMs: 0,
      });
      emitDue(kit, droplets, emission);
    },
    update(delta) {
      for (const emission of emissions) {
        if (!emission.active) continue;
        emission.elapsedMs += delta;
        emitDue(kit, droplets, emission);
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
