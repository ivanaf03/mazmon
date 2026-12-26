import { createBeamShape } from './beam.js';
import { createDashShape } from './dash.js';
import { createFissureShape } from './fissure.js';
import { createFlashes } from './flashes.js';
import { createLobShape } from './lob.js';
import { createProjectileShape } from './projectile.js';
import { createProjectiles } from './projectiles.js';
import { createShadowStepShape } from './shadowStep.js';
import { createStreamShape } from './stream.js';
import { createWaveShape } from './wave.js';
import { createZones } from './zones.js';

const SHAPE_FACTORIES = {
  projectile: createProjectileShape,
  stream: createStreamShape,
  lob: createLobShape,
  dash: createDashShape,
  fissure: createFissureShape,
  shadowStep: createShadowStepShape,
  wave: createWaveShape,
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
  const shotPools = [];
  kit.isSmothered = ({ actor, isBoss }) =>
    !isBoss && options.terrain.isInsideWall({ x: actor.x, y: actor.feetY() });
  kit.fizzle = ({ actor }, attack) =>
    options.effects.burst(
      { x: actor.x, y: actor.y },
      { color: options.colorOf(attack.type), count: options.effectRules.burst.fizzle },
    );
  kit.createProjectiles = (size) => {
    const projectiles = createProjectiles(kit, size);
    shotPools.push(projectiles);
    return projectiles;
  };
  kit.eraseShots = (...circle) => shotPools.forEach((shots) => shots.erase(...circle));
  kit.zones = createZones(kit, pools.zones);
  const shapes = createShapes(kit);
  const updatingShapes = Object.values(shapes).filter((shape) => shape.update);
  const clearingShapes = Object.values(shapes).filter((shape) => shape.clearFrom);

  function isAvailable(fighter, attack) {
    return !attack.settings.exclusive || !shapes[attack.shape].isActive(fighter, attack);
  }

  function perform(fighter, attack, aim) {
    if (kit.isSmothered(fighter)) kit.fizzle(fighter, attack);
    else shapes[attack.shape].perform(fighter, attack, aim);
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
    isAvailable,
    perform,
    shoot: (fighter, attack, launches) => shapes.projectile.shoot(fighter, attack, launches),
    update,
    clearFrom,
  };
}
