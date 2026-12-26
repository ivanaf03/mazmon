import { distanceBetween, pointAt } from '../../core/combat/geometry.js';
import { DEPTHS, FILLS } from '../ui/theme.js';
import { fanAngles } from './fan.js';
import { setVelocity, steerShot } from './flight.js';
import { outlineShape } from './outline.js';

const ABOVE_ACTORS_DEPTH = DEPTHS.projectiles;
const MS_PER_SECOND = 1000;
const BLOCK_RULE = 'block';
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
    radius: 0,
    returning: false,
    angle: 0,
    traveled: 0,
    launchTile: null,
    sinceTrail: 0,
    hits: new Map(),
  };
  releaseShot(shot);
  return shot;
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

function canHit({ flight }, foe, now) {
  if (!foe.alive) return false;
  const lastHit = flight.hits.get(foe.id);
  if (lastHit === undefined) return true;
  return flight.settings.rehitMs !== undefined && now - lastHit >= flight.settings.rehitMs;
}

function turnBack({ flight }) {
  flight.returning = true;
  flight.hits.clear();
}

function canTurnBack({ flight }) {
  return flight.settings.returns && !flight.returning;
}

function checkHits(kit, shot) {
  const { flight } = shot;
  const now = kit.now();
  for (const foe of kit.foesOf(flight.fighter)) {
    if (!canHit(shot, foe, now)) continue;
    if (distanceBetween(shot, foe.actor) > kit.hurtRadius + flight.radius) continue;
    flight.hits.set(foe.id, now);
    kit.strike(flight.fighter, foe, flight.attack, { x: shot.x, y: shot.y });
    if (canTurnBack(shot)) {
      turnBack(shot);
      checkHits(kit, shot);
      return;
    }
    if (flight.hits.size <= flight.settings.pierce) continue;
    impact(kit, shot, kit.effectRules.burst.count);
    return;
  }
}

function isSameTile(first, second) {
  return first !== null && first.x === second.x && first.y === second.y;
}

function hitsTerrain(kit, shot) {
  const { flight } = shot;
  if (flight.returning) return false;
  const tile = kit.terrain.tileAt(shot);
  if (isSameTile(flight.launchTile, tile)) return false;
  flight.launchTile = null;
  const stop = kit.terrain.attackStopAt(tile, flight.attack.obstacles);
  if (!stop) return false;
  if (stop.breaks) kit.terrain.breakAt(tile);
  return true;
}

function isHome(kit, shot) {
  const { returning, fighter } = shot.flight;
  if (!returning) return false;
  return !fighter.alive || distanceBetween(shot, fighter.actor) <= kit.hurtRadius;
}

function endFlight(kit, shot, sparks) {
  if (canTurnBack(shot)) {
    turnBack(shot);
    return;
  }
  impact(kit, shot, sparks);
}

function advance(kit, shot, delta) {
  const { flight } = shot;
  flight.traveled += (flight.settings.speed * delta) / MS_PER_SECOND;
  checkHits(kit, shot);
  if (!shot.active) return;
  if (isHome(kit, shot)) {
    releaseShot(shot);
    return;
  }
  const { burst } = kit.effectRules;
  if (!flight.returning && flight.traveled >= flight.attack.range)
    endFlight(kit, shot, burst.fizzle);
  else if (hitsTerrain(kit, shot)) endFlight(kit, shot, burst.count);
  if (!shot.active) return;
  leaveTrail(kit, shot, delta);
  steerShot(kit, shot, delta);
}

function shardAttack(attack) {
  const { shards } = attack.settings;
  return {
    ...attack,
    power: attack.power * shards.powerRatio,
    impact: attack.impact * shards.powerRatio,
    range: shards.range,
    obstacles: BLOCK_RULE,
    effects: [],
    settings: { speed: shards.speed, radius: shards.radius, pierce: 0 },
  };
}

export function createProjectiles(kit, size) {
  const { scene } = kit;
  const pool = scene.physics.add.group({ maxSize: size });
  for (let index = 0; index < size; index += 1) createShot(scene, pool);
  const activeShots = () => pool.getChildren().filter((shot) => shot.active);

  function dress(shot, attack, position) {
    const { radius } = attack.settings;
    outlineShape(shot.setRadius(radius).setFillStyle(kit.colorOf(attack.type)));
    shot.body.enable = true;
    shot.body.setCircle(radius);
    shot.body.reset(position.x, position.y);
    shot.setActive(true).setVisible(true);
  }

  function launch(fighter, attack, { angle, origin = fighter.actor }) {
    const shot = pool.getFirstDead(false);
    if (!shot) return null;
    const { settings } = attack;
    Object.assign(shot.flight, {
      fighter,
      attack,
      angle,
      settings,
      radius: settings.radius,
      traveled: 0,
      launchTile: kit.terrain.tileAt(origin),
      sinceTrail: 0,
      returning: false,
    });
    shot.flight.hits.clear();
    dress(shot, attack, origin);
    setVelocity(shot);
    kit.effects.flash(pointAt(origin, angle, kit.hurtRadius), {
      color: kit.colorOf(attack.type),
      radius: kit.effectRules.flash.radius,
    });
    return shot;
  }

  function burstIntoShards({ fighter, attack, angle, origin, struckIds }) {
    const shards = shardAttack(attack);
    const backwards = angle + Math.PI;
    for (const shardAngle of fanAngles(backwards, attack.settings.shards)) {
      const shard = launch(fighter, shards, { angle: shardAngle, origin });
      struckIds.forEach((id) => shard?.flight.hits.set(id, kit.now()));
    }
  }

  function update(delta) {
    const shattered = [];
    for (const shot of activeShots()) {
      advance(kit, shot, delta);
      const { fighter, attack, angle, settings, hits } = shot.flight;
      if (shot.active || !settings.shards || !fighter.alive) continue;
      const origin = { x: shot.x, y: shot.y };
      shattered.push({ fighter, attack, angle, origin, struckIds: [...hits.keys()] });
    }
    shattered.forEach(burstIntoShards);
  }

  function erase(fighter, center, radius) {
    activeShots()
      .filter(({ flight }) => flight.fighter.team !== fighter.team && !flight.fighter.isBoss)
      .filter((shot) => distanceBetween(center, shot) <= radius)
      .forEach((shot) => impact(kit, shot, kit.effectRules.burst.fizzle));
  }

  function releaseFrom(fighter) {
    activeShots()
      .filter((shot) => shot.flight.fighter === fighter)
      .forEach(releaseShot);
  }

  function isActive(fighter, attack) {
    return activeShots().some(
      ({ flight }) => flight.fighter === fighter && flight.attack === attack,
    );
  }

  return { launch, update, erase, releaseFrom, isActive };
}
