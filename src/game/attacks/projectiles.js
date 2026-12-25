import { distanceBetween, pointAt, rotateToward } from '../../core/combat/geometry.js';
import { angleBetween } from '../../core/movement/direction.js';
import { DEPTHS, FILLS } from '../ui/theme.js';
import { outlineShape } from './outline.js';

const ABOVE_ACTORS_DEPTH = DEPTHS.projectiles;
const MS_PER_SECOND = 1000;
const PLACEHOLDER_RADIUS = 1;
const PLACEHOLDER_COLOR = FILLS.placeholder;

function releaseShot(shot) {
  shot.body.stop();
  shot.body.enable = false;
  shot.setActive(false).setVisible(false);
}

function createShot(scene, pool) {
  const shot = scene.add
    .circle(0, 0, PLACEHOLDER_RADIUS, PLACEHOLDER_COLOR)
    .setDepth(ABOVE_ACTORS_DEPTH);
  pool.add(shot);
  shot.flight = {
    fighter: null,
    attack: null,
    settings: null,
    angle: 0,
    traveled: 0,
    launchTile: null,
    sinceTrail: 0,
    hitIds: new Set(),
  };
  releaseShot(shot);
  return shot;
}

function setVelocity(shot) {
  const { angle, settings } = shot.flight;
  shot.body.setVelocity(Math.cos(angle) * settings.speed, Math.sin(angle) * settings.speed);
}

function nearestFoe(kit, shot) {
  let nearest = null;
  let nearestDistance = Infinity;
  for (const foe of kit.foesOf(shot.flight.fighter)) {
    if (!foe.alive || shot.flight.hitIds.has(foe.id)) continue;
    const distance = distanceBetween(shot, foe.actor);
    if (distance < nearestDistance) {
      nearest = foe;
      nearestDistance = distance;
    }
  }
  return nearest;
}

function steer(kit, shot, delta) {
  const { settings } = shot.flight;
  if (settings.homingTurnRate === 0) return;
  const target = nearestFoe(kit, shot);
  if (!target) return;
  const maxTurn = (settings.homingTurnRate * delta) / MS_PER_SECOND;
  shot.flight.angle = rotateToward(shot.flight.angle, angleBetween(shot, target.actor), maxTurn);
  setVelocity(shot);
}

function colorOf(kit, shot) {
  return kit.colorOf(shot.flight.attack.type);
}

function impact(kit, shot, count) {
  kit.effects.burst({ x: shot.x, y: shot.y }, { color: colorOf(kit, shot), count });
  releaseShot(shot);
}

function leaveTrail(kit, shot, delta) {
  const { flight } = shot;
  flight.sinceTrail += delta;
  if (flight.sinceTrail < kit.effectRules.trail.everyMs) return;
  flight.sinceTrail = 0;
  kit.effects.trail({ x: shot.x, y: shot.y }, colorOf(kit, shot));
}

function checkHits(kit, shot) {
  const { flight } = shot;
  const reach = kit.hurtRadius + flight.settings.radius;
  for (const foe of kit.foesOf(flight.fighter)) {
    if (!foe.alive || flight.hitIds.has(foe.id)) continue;
    if (distanceBetween(shot, foe.actor) > reach) continue;
    flight.hitIds.add(foe.id);
    kit.strike(flight.fighter, foe, flight.attack, { x: shot.x, y: shot.y });
    if (flight.hitIds.size > flight.settings.pierce) {
      impact(kit, shot, kit.effectRules.burst.count);
      return;
    }
  }
}

function isSameTile(first, second) {
  return first !== null && first.x === second.x && first.y === second.y;
}

function hitsTerrain(kit, shot) {
  const { flight } = shot;
  const tile = kit.terrain.tileAt(shot);
  if (isSameTile(flight.launchTile, tile)) return false;
  flight.launchTile = null;
  const stop = kit.terrain.attackStopAt(tile, flight.attack.obstacles);
  if (!stop) return false;
  if (stop.breaks) kit.terrain.breakAt(tile);
  return true;
}

function advance(kit, shot, delta) {
  const { flight } = shot;
  flight.traveled += (flight.settings.speed * delta) / MS_PER_SECOND;
  if (flight.traveled >= flight.attack.range) {
    impact(kit, shot, kit.effectRules.burst.fizzle);
    return;
  }
  if (hitsTerrain(kit, shot)) {
    impact(kit, shot, kit.effectRules.burst.count);
    return;
  }
  leaveTrail(kit, shot, delta);
  steer(kit, shot, delta);
  checkHits(kit, shot);
}

export function createProjectiles(kit, size) {
  const { scene } = kit;
  const pool = scene.physics.add.group({ maxSize: size });
  for (let index = 0; index < size; index += 1) createShot(scene, pool);

  function launch(fighter, attack, angle, settings) {
    const shot = pool.getFirstDead(false);
    if (!shot) return;
    const launchTile = kit.terrain.tileAt(fighter.actor);
    Object.assign(shot.flight, {
      fighter,
      attack,
      angle,
      settings,
      traveled: 0,
      launchTile,
      sinceTrail: 0,
    });
    shot.flight.hitIds.clear();
    outlineShape(shot.setRadius(settings.radius).setFillStyle(kit.colorOf(attack.type)));
    shot.body.enable = true;
    shot.body.setCircle(settings.radius);
    shot.body.reset(fighter.actor.x, fighter.actor.y);
    shot.setActive(true).setVisible(true);
    setVelocity(shot);
    kit.effects.flash(pointAt(fighter.actor, angle, kit.hurtRadius), {
      color: kit.colorOf(attack.type),
      radius: kit.effectRules.flash.radius,
    });
  }

  function update(delta) {
    for (const shot of pool.getChildren()) {
      if (shot.active) advance(kit, shot, delta);
    }
  }

  function releaseFrom(fighter) {
    for (const shot of pool.getChildren()) {
      if (shot.active && shot.flight.fighter === fighter) releaseShot(shot);
    }
  }

  return { launch, update, releaseFrom };
}
