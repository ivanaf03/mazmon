import { walkableTiles } from '../../rooms/reach.js';
import { distanceBetween, pointAt } from '../geometry.js';
import { anyAreaContains } from './areas.js';

const FULL_TURN = Math.PI * 2;

export function arenaOf(model, margin) {
  const tiles = walkableTiles(model);
  const xs = tiles.map((tile) => tile.x);
  const ys = tiles.map((tile) => tile.y);
  const size = model.tileSize;
  return {
    left: Math.min(...xs) * size + margin,
    top: Math.min(...ys) * size + margin,
    right: (Math.max(...xs) + 1) * size - margin,
    bottom: (Math.max(...ys) + 1) * size - margin,
  };
}

export function shiftArena(arena, offset) {
  return {
    left: arena.left + offset.x,
    top: arena.top + offset.y,
    right: arena.right + offset.x,
    bottom: arena.bottom + offset.y,
  };
}

export function arenaCenter(arena) {
  return { x: (arena.left + arena.right) / 2, y: (arena.top + arena.bottom) / 2 };
}

export function clampToArena(point, arena) {
  return {
    x: Math.min(arena.right, Math.max(arena.left, point.x)),
    y: Math.min(arena.bottom, Math.max(arena.top, point.y)),
  };
}

export function isInArena(point, arena) {
  return (
    point.x >= arena.left &&
    point.x <= arena.right &&
    point.y >= arena.top &&
    point.y <= arena.bottom
  );
}

export function randomPointIn(arena, roll) {
  return {
    x: arena.left + roll() * (arena.right - arena.left),
    y: arena.top + roll() * (arena.bottom - arena.top),
  };
}

export function randomAngle(roll) {
  return roll() * FULL_TURN;
}

export function findPoint({ attempts, isValid, propose, fallback }) {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const candidate = propose();
    if (isValid(candidate)) return candidate;
  }
  return fallback;
}

export function reachablePoint({ from, distance, arena, hazards, padding, attempts }, roll) {
  return findPoint({
    attempts,
    propose: () => clampToArena(pointAt(from, randomAngle(roll), roll() * distance), arena),
    isValid: (point) => !anyAreaContains(hazards, point, padding),
    fallback: clampToArena(from, arena),
  });
}

export function pointAwayFrom({ avoid, minimumDistance, arena, attempts }, roll) {
  return findPoint({
    attempts,
    propose: () => randomPointIn(arena, roll),
    isValid: (point) => distanceBetween(point, avoid) >= minimumDistance,
    fallback: arenaCenter(arena),
  });
}

function exitDistance(origin, direction, low, high) {
  if (direction > 0) return (high - origin) / direction;
  if (direction < 0) return (low - origin) / direction;
  return Infinity;
}

export function rayToEdge(origin, angle, arena, maxLength = Infinity) {
  const directionX = Math.cos(angle);
  const directionY = Math.sin(angle);
  const length = Math.min(
    maxLength,
    exitDistance(origin.x, directionX, arena.left, arena.right),
    exitDistance(origin.y, directionY, arena.top, arena.bottom),
  );
  return pointAt(origin, angle, Math.max(0, length));
}
