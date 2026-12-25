import { createAreaShape } from './area.js';
import { createBeamShape } from './beam.js';
import { createConeShape } from './cone.js';
import { createFlashes } from './flashes.js';
import { createMeleeShape } from './melee.js';
import { createProjectileShape } from './projectile.js';
import { createProjectiles } from './projectiles.js';
import { createStreamShape } from './stream.js';
import { styleFor } from './targeting.js';
import { createZones } from './zones.js';

const SHAPE_FACTORIES = {
  projectile: createProjectileShape,
  stream: createStreamShape,
  cone: createConeShape,
  melee: createMeleeShape,
  area: createAreaShape,
  beam: createBeamShape,
};

function createShapes(kit) {
  return Object.fromEntries(
    Object.entries(SHAPE_FACTORIES).map(([shape, factory]) => [shape, factory(kit)]),
  );
}

export function createAttackSystem(scene, options) {
  const { pools } = options.visuals;
  const kit = { scene, ...options, flashes: createFlashes(scene, pools.flashes) };
  kit.createProjectiles = (size) => createProjectiles(kit, size);
  kit.zones = createZones(kit, pools.zones);
  const shapes = createShapes(kit);
  const updatingShapes = Object.values(shapes).filter((shape) => shape.update);
  const clearingShapes = Object.values(shapes).filter((shape) => shape.clearFrom);

  function warn(fighter, attack, aim, durationMs) {
    const style = styleFor(kit, attack, kit.visuals.warningAlpha);
    const outline = shapes[attack.shape].outline;
    kit.flashes.show((graphics) => outline(graphics, fighter, attack, aim, style), durationMs);
  }

  function update(delta) {
    kit.flashes.update(delta);
    kit.zones.update(delta);
    updatingShapes.forEach((shape) => shape.update(delta));
  }

  function clearFrom(fighter) {
    clearingShapes.forEach((shape) => shape.clearFrom(fighter));
    kit.zones.clearFrom(fighter);
  }

  return {
    flashes: kit.flashes,
    animationFor: (attack) => shapes[attack.shape].animation,
    perform: (fighter, attack, aim) => shapes[attack.shape].perform(fighter, attack, aim),
    shoot: (fighter, attack, angles) => shapes.projectile.shoot(fighter, attack, angles),
    warn,
    update,
    clearFrom,
  };
}
