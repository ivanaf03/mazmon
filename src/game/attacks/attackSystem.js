import { createTelegraphs } from '../boss/telegraphs.js';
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
};

function createShapes(kit) {
  return Object.fromEntries(
    Object.entries(SHAPE_FACTORIES).map(([shape, factory]) => [shape, factory(kit)]),
  );
}

function createFloor(scene, { visuals, floorVisuals, hurtRadius, motifs }) {
  return createTelegraphs(scene, {
    visuals: { ...floorVisuals, telegraphPool: visuals.pools.floor },
    lineWidth: visuals.lineWidth,
    hurtRadius,
    motifs: motifs.light,
  });
}

export function createAttackSystem(scene, options) {
  const { pools } = options.visuals;
  const kit = {
    scene,
    ...options,
    flashes: createFlashes(scene, pools.flashes),
    floor: createFloor(scene, options),
  };
  kit.lookOf = ({ type }) => ({ color: options.colorOf(type), type });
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

  function perform(fighter, attack, aim) {
    if (kit.isSmothered(fighter)) kit.fizzle(fighter, attack);
    else shapes[attack.shape].perform(fighter, attack, aim);
  }

  function update(delta) {
    kit.flashes.update(delta);
    kit.floor.update(delta);
    kit.zones.update(delta);
    updatingShapes.forEach((shape) => shape.update(delta));
  }

  function clearFrom(fighter) {
    clearingShapes.forEach((shape) => shape.clearFrom(fighter));
    kit.zones.clearFrom(fighter);
  }

  function dangersFor(team) {
    return {
      shots: shotPools.flatMap((shots) => shots.against(team)),
      landings: shapes.lob.landingsAgainst(team),
      zones: kit.zones.against(team),
    };
  }

  return {
    flashes: kit.flashes,
    floor: kit.floor,
    animationFor: (attack) => shapes[attack.shape].animation,
    perform,
    shoot: (fighter, attack, launches) => shapes.projectile.shoot(fighter, attack, launches),
    erase: (...circle) => kit.eraseShots(...circle),
    spill: (fighter, attack, { center, spec }) =>
      kit.zones.spawn({ fighter, attack, center, spec }),
    dangersFor,
    update,
    clearFrom,
  };
}
