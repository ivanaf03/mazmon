import { distanceBetween, reflectAngle } from '../../core/combat/geometry.js';
import { drawWeb } from './drawing.js';
import { flightProgress, setVelocity } from './flight.js';

export function releaseShot(shot) {
  shot.body.stop();
  shot.body.enable = false;
  shot.setActive(false).setVisible(false);
}

export function burstShot(kit, shot, count) {
  const color = kit.colorOf(shot.flight.attack.type);
  kit.effects.burst({ x: shot.x, y: shot.y }, { color, count });
  releaseShot(shot);
}

export function endFlight(kit, shot, sparks) {
  const { fighter, attack, settings, last } = shot.flight;
  if (settings.web) {
    kit.zones.spawn({ fighter, attack, center: { ...last }, spec: settings.web, draw: drawWeb });
  }
  burstShot(kit, shot, sparks);
}

function canHit({ flight }, foe, now) {
  if (!foe.alive) return false;
  const lastHit = flight.hits.get(foe.id);
  if (lastHit === undefined) return true;
  return flight.settings.rehitMs !== undefined && now - lastHit >= flight.settings.rehitMs;
}

function preyBoost(kit, { settings, fighter }, foe) {
  return settings.web && kit.zones.hasTrapped(fighter, foe) ? settings.web.preyMultiplier : 1;
}

function flightBoost(flight) {
  const { flightMultiplier = 1 } = flight.settings;
  return 1 + (flightMultiplier - 1) * flightProgress(flight);
}

function attackAgainst(kit, flight, foe) {
  const { attack } = flight;
  return { ...attack, power: attack.power * preyBoost(kit, flight, foe) * flightBoost(flight) };
}

export function checkHits(kit, shot) {
  const { flight } = shot;
  const now = kit.now();
  for (const foe of kit.foesOf(flight.fighter)) {
    if (!canHit(shot, foe, now)) continue;
    if (distanceBetween(shot, foe.actor) > kit.hurtRadius + flight.radius) continue;
    flight.hits.set(foe.id, now);
    const origin = { x: shot.x, y: shot.y };
    kit.strike(flight.fighter, foe, attackAgainst(kit, flight, foe), origin);
    if (flight.spentHits + flight.hits.size <= flight.settings.pierce) continue;
    endFlight(kit, shot, kit.effectRules.burst.count);
    return;
  }
}

function blockedAxes(kit, shot) {
  const { attack, last } = shot.flight;
  const isBlocked = (point) =>
    kit.terrain.attackStopAt(kit.terrain.tileAt(point), attack.obstacles) !== null;
  const flipsX = isBlocked({ x: shot.x, y: last.y });
  const flipsY = isBlocked({ x: last.x, y: shot.y });
  return flipsX || flipsY ? { flipsX, flipsY } : { flipsX: true, flipsY: true };
}

function bounce(kit, shot) {
  const { flight } = shot;
  const { powerMultiplier, growth } = flight.settings.bounces;
  flight.angle = reflectAngle(flight.angle, blockedAxes(kit, shot));
  flight.attack = { ...flight.attack, power: flight.attack.power * powerMultiplier };
  flight.bounces += 1;
  flight.spentHits += flight.hits.size;
  flight.hits.clear();
  flight.radius += growth;
  shot.body.reset(flight.last.x, flight.last.y);
  setVelocity(shot);
  kit.effects.hit({ x: shot.x, y: shot.y }, kit.colorOf(flight.attack.type));
}

function isSameTile(first, second) {
  return first !== null && first.x === second.x && first.y === second.y;
}

export function meetTerrain(kit, shot) {
  const { flight } = shot;
  const tile = kit.terrain.tileAt(shot);
  if (isSameTile(flight.launchTile, tile)) return;
  flight.launchTile = null;
  const stop = kit.terrain.attackStopAt(tile, flight.attack.obstacles);
  if (!stop) return;
  if (stop.breaks) kit.terrain.breakAt(tile);
  if (flight.bounces < (flight.settings.bounces?.count ?? 0)) bounce(kit, shot);
  else endFlight(kit, shot, kit.effectRules.burst.count);
}
