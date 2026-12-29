import { distanceBetween, pointAt } from '../../core/combat/geometry.js';
import { DEPTHS } from '../ui/theme.js';
import { SHOT_TEXTURE } from './art/shotArt.js';
import { fanAngles } from './fan.js';
import { setVelocity, steerShot } from './flight.js';
import { beginRecall, canBeRecalled, isRecallOver, steerRecall } from './recall.js';
import { burstShot, checkHits, endFlight, meetTerrain, releaseShot } from './shotContact.js';
import { dressShot, fitBody } from './shotLook.js';

const ABOVE_ACTORS_DEPTH = DEPTHS.projectiles;
const MS_PER_SECOND = 1000;
const BLOCK_RULE = 'block';

function createShot(scene, pool) {
  const shot = scene.add.image(0, 0, SHOT_TEXTURE).setDepth(ABOVE_ACTORS_DEPTH);
  pool.add(shot);
  shot.flight = {
    fighter: null,
    attack: null,
    settings: null,
    radius: 0,
    speed: 0,
    maxTravel: 0,
    recall: null,
    bounces: 0,
    spentHits: 0,
    last: { x: 0, y: 0 },
    angle: 0,
    canHome: true,
    traveled: 0,
    elapsedMs: 0,
    launchTile: null,
    sinceTrail: 0,
    hits: new Map(),
  };
  releaseShot(shot);
  return shot;
}

function leaveTrail(kit, shot, delta) {
  const { flight } = shot;
  flight.sinceTrail += delta;
  if (flight.sinceTrail < kit.effectRules.trail.everyMs) return;
  flight.sinceTrail = 0;
  kit.effects.trail({ x: shot.x, y: shot.y }, kit.colorOf(flight.attack.type));
}

function continueFlight(kit, shot) {
  const { flight } = shot;
  const isSpent = flight.traveled >= flight.maxTravel;
  if (isSpent && canBeRecalled(shot)) beginRecall(shot);
  else if (isSpent || isRecallOver(kit, shot)) endFlight(kit, shot, kit.effectRules.burst.fizzle);
  else meetTerrain(kit, shot);
}

function advance(kit, shot, delta) {
  const { flight } = shot;
  flight.elapsedMs += delta;
  flight.traveled += (flight.speed * delta) / MS_PER_SECOND;
  checkHits(kit, shot);
  if (!shot.active) return;
  continueFlight(kit, shot);
  if (!shot.active) return;
  leaveTrail(kit, shot, delta);
  if (flight.recall) steerRecall(shot, delta);
  else steerShot(kit, shot, delta);
  dressShot(kit, shot);
  flight.last.x = shot.x;
  flight.last.y = shot.y;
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

  function placeShot(shot, position) {
    dressShot(kit, shot);
    shot.body.enable = true;
    fitBody(shot);
    shot.body.reset(position.x, position.y);
    shot.setActive(true).setVisible(true);
  }

  function launch(fighter, attack, { angle, origin = fighter.actor, canHome = true }) {
    const shot = pool.getFirstDead(false);
    if (!shot) return null;
    const { settings } = attack;
    Object.assign(shot.flight, {
      fighter,
      attack,
      angle,
      canHome,
      settings,
      radius: settings.radius,
      speed: settings.speed,
      maxTravel: attack.range,
      recall: null,
      traveled: 0,
      elapsedMs: 0,
      launchTile: kit.terrain.tileAt(origin),
      sinceTrail: 0,
      bounces: 0,
      spentHits: 0,
      last: { x: origin.x, y: origin.y },
    });
    shot.flight.hits.clear();
    placeShot(shot, origin);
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
      .forEach((shot) => burstShot(kit, shot, kit.effectRules.burst.fizzle));
  }

  function releaseFrom(fighter) {
    activeShots()
      .filter((shot) => shot.flight.fighter === fighter)
      .forEach(releaseShot);
  }

  function against(team) {
    return activeShots()
      .filter(({ flight }) => flight.fighter.team !== team)
      .map(({ x, y, flight }) => ({
        x,
        y,
        angle: flight.angle,
        speed: flight.speed,
        radius: flight.radius,
        rule: flight.attack.obstacles,
      }));
  }

  return { launch, update, erase, releaseFrom, against };
}
