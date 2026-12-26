import { angleBetween } from '../../../movement/direction.js';
import { distanceBetween } from '../../geometry.js';

export const SAFE_MARGIN = 4;
export const SHOT_SPEED_LIMIT = 1.5;
export const FOLLOW_RATIO = 0.8;

export const STEP_KINDS = Object.freeze({
  strike: 'strike',
  wave: 'wave',
  shots: 'shots',
  teleport: 'teleport',
  dash: 'dash',
  move: 'move',
  clones: 'clones',
  cocoon: 'cocoon',
});

export function waveSteps({ waves, intervalMs }, build) {
  return Array.from({ length: waves }, (unused, wave) => ({
    atMs: wave * intervalMs,
    build: (live) => build(live, wave),
  }));
}

export function inOrder(steps) {
  return [...steps].sort((first, second) => first.atMs - second.atMs);
}

export function lastWaveEnd({ waves, intervalMs, warnMs }) {
  return (waves - 1) * intervalMs + warnMs;
}

export function strikeStep(warnMs, areas, linger = null) {
  return { kind: STEP_KINDS.strike, warnMs, areas, linger };
}

export function bodyHalfAngle(origin, point, hurtRadius) {
  const distance = Math.max(distanceBetween(origin, point), hurtRadius);
  return Math.asin(Math.min(1, hurtRadius / distance));
}

export function gapToward(origin, point, { gapHalfAngle, hurtRadius }, roll) {
  const allowed = Math.max(0, gapHalfAngle - bodyHalfAngle(origin, point, hurtRadius));
  return angleBetween(origin, point) + (roll() * 2 - 1) * allowed;
}

export function canReachGap(gapHalfAngle, { hurtRadius, reach }, warnMs) {
  if (gapHalfAngle <= 0) return false;
  return hurtRadius / Math.sin(Math.min(gapHalfAngle, Math.PI / 2)) <= reach(warnMs);
}

export function degreesToRadians(degrees) {
  return (degrees * Math.PI) / 180;
}
