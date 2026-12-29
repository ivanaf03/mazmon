import { distanceBetween } from '../../core/combat/geometry.js';
import { angleBetween } from '../../core/movement/direction.js';
import { setVelocity } from './flight.js';

export function canBeRecalled({ flight }) {
  return flight.settings.recall !== undefined && flight.recall === null;
}

export function beginRecall(shot) {
  const { flight } = shot;
  flight.recall = { hoverMs: flight.settings.recall.hoverMs, isReturning: false };
  flight.traveled = 0;
  flight.speed = 0;
  setVelocity(shot);
}

function turnBack(flight) {
  const { speed, range, effects } = flight.settings.recall;
  flight.recall.isReturning = true;
  flight.attack = { ...flight.attack, effects };
  flight.speed = speed;
  flight.maxTravel = range;
  flight.launchTile = null;
  flight.spentHits = 0;
  flight.hits.clear();
}

export function steerRecall(shot, delta) {
  const { flight } = shot;
  flight.recall.hoverMs -= delta;
  if (flight.recall.hoverMs > 0) return;
  if (!flight.recall.isReturning) turnBack(flight);
  flight.angle = angleBetween(shot, flight.fighter.actor);
  setVelocity(shot);
}

export function isRecallOver(kit, shot) {
  const { recall, fighter } = shot.flight;
  if (!recall) return false;
  if (!fighter.alive) return true;
  return recall.isReturning && distanceBetween(shot, fighter.actor) <= kit.hurtRadius;
}
