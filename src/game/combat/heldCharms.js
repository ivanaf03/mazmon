import { createBlooms } from './blooms.js';
import { createOrbits } from './orbits.js';

export function createHeldCharms(scene, { fighters, attacks, now, rules, hurt, apply }) {
  const orbits = createOrbits(scene, { fighters, attacks, now, hurt, scale: rules.orbitScale });
  const blooms = createBlooms(scene, { fighters, now, apply, rules: rules.bloom });
  return {
    bloom: blooms.bloom,
    update() {
      orbits.update();
      blooms.update();
    },
  };
}
