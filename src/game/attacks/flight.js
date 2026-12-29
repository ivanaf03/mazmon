import { distanceBetween, rotateToward } from '../../core/combat/geometry.js';
import { angleBetween } from '../../core/movement/direction.js';

const MS_PER_SECOND = 1000;

export function setVelocity(shot) {
  const { angle, speed } = shot.flight;
  shot.body.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
}

function nearestFoe(kit, shot) {
  return kit
    .foesOf(shot.flight.fighter)
    .filter((foe) => foe.alive && !shot.flight.hits.has(foe.id))
    .map((foe) => ({ foe, distance: distanceBetween(shot, foe.actor) }))
    .reduce((best, entry) => (!best || entry.distance < best.distance ? entry : best), null)?.foe;
}

function home(kit, shot, delta) {
  const { canHome, settings } = shot.flight;
  if (!canHome || !settings.homingTurnRate) return;
  const target = nearestFoe(kit, shot);
  if (!target) return;
  const maxTurn = (settings.homingTurnRate * delta) / MS_PER_SECOND;
  shot.flight.angle = rotateToward(shot.flight.angle, angleBetween(shot, target.actor), maxTurn);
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

export function flightProgress({ attack, traveled }) {
  return Math.min(1, traveled / attack.range);
}

function grow(shot) {
  const { settings } = shot.flight;
  if (!settings.endRadius) return;
  const progress = flightProgress(shot.flight);
  shot.flight.radius = settings.radius + (settings.endRadius - settings.radius) * progress;
}

export function steerShot(kit, shot, delta) {
  home(kit, shot, delta);
  pullFoes(kit, shot);
  grow(shot);
}
