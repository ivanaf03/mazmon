import { distanceBetween, rotateToward } from '../../core/combat/geometry.js';
import { angleBetween } from '../../core/movement/direction.js';

const MS_PER_SECOND = 1000;

export function setVelocity(shot) {
  const { angle, settings } = shot.flight;
  shot.body.setVelocity(Math.cos(angle) * settings.speed, Math.sin(angle) * settings.speed);
}

function nearestFoe(kit, shot) {
  return kit
    .foesOf(shot.flight.fighter)
    .filter((foe) => foe.alive && !shot.flight.hits.has(foe.id))
    .map((foe) => ({ foe, distance: distanceBetween(shot, foe.actor) }))
    .reduce((best, entry) => (!best || entry.distance < best.distance ? entry : best), null)?.foe;
}

function home(kit, shot, delta) {
  const { homingTurnRate } = shot.flight.settings;
  if (!homingTurnRate) return;
  const target = nearestFoe(kit, shot);
  if (!target) return;
  const maxTurn = (homingTurnRate * delta) / MS_PER_SECOND;
  shot.flight.angle = rotateToward(shot.flight.angle, angleBetween(shot, target.actor), maxTurn);
  setVelocity(shot);
}

function comeBack(shot) {
  if (!shot.flight.returning) return;
  shot.flight.angle = angleBetween(shot, shot.flight.fighter.actor);
  setVelocity(shot);
}

function pullFoes(kit, shot) {
  const { fighter, settings } = shot.flight;
  if (!settings.pull) return;
  for (const foe of kit.foesOf(fighter)) {
    if (foe.knockback && distanceBetween(shot, foe.actor) <= settings.pull.radius)
      foe.actor.driftToward(shot, settings.pull.speed);
  }
}

function grow(shot) {
  const { settings, attack, traveled } = shot.flight;
  if (!settings.endRadius) return;
  const progress = Math.min(1, traveled / attack.range);
  shot.flight.radius = settings.radius + (settings.endRadius - settings.radius) * progress;
  shot.setRadius(shot.flight.radius);
}

export function steerShot(kit, shot, delta) {
  home(kit, shot, delta);
  comeBack(shot);
  pullFoes(kit, shot);
  grow(shot);
}
