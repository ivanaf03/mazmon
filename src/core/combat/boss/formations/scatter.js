import { angleBetween } from '../../../movement/direction.js';
import { distanceBetween, pointAt } from '../../geometry.js';
import { circleArea } from '../areas.js';
import {
  arenaCenter,
  findPoint,
  isInArena,
  randomAngle,
  randomPointIn,
  reachablePoint,
} from '../arena.js';
import { SAFE_MARGIN, lastWaveEnd, strikeStep, waveSteps } from './waves.js';

const SAFE_REACH_RATIO = 0.7;
const FULL_TURN = Math.PI * 2;

function safePointFor(live, { radius, warnMs }) {
  const away = radius + live.hurtRadius + SAFE_MARGIN;
  const distance = Math.max(away, live.reach(warnMs) * SAFE_REACH_RATIO);
  return reachablePoint(
    {
      from: live.player,
      distance,
      arena: live.field,
      hazards: live.hazards,
      padding: live.hurtRadius,
      attempts: live.attempts,
    },
    live.roll,
  );
}

export function randomCircles(live, { count, radius, warnMs }) {
  const safe = safePointFor(live, { radius, warnMs });
  const clearance = radius + live.hurtRadius + SAFE_MARGIN;
  const keepsSafe = (center) => distanceBetween(center, safe) > clearance;
  const aimed = keepsSafe(live.player) ? [live.player] : [];
  const scattered = Array.from({ length: count - aimed.length }, () =>
    findPoint({
      attempts: live.attempts,
      propose: () => randomPointIn(live.field, live.roll),
      isValid: keepsSafe,
      fallback: null,
    }),
  );
  return [...aimed, ...scattered]
    .filter(Boolean)
    .map((center) => circleArea({ ...center }, radius));
}

function aroundPlayer(live, { count, radius, distance }) {
  const around = count - 1;
  const start = randomAngle(live.roll);
  const ring = Array.from({ length: around }, (unused, index) =>
    circleArea(pointAt(live.player, start + (FULL_TURN * index) / around, distance), radius),
  );
  return [circleArea({ ...live.player }, radius), ...ring];
}

function gridCircles(live, { radius }, wave, parity) {
  const cell = radius * 2;
  const { left, top, right, bottom } = live.arena;
  const circles = [];
  for (let row = 0; top + row * cell < bottom; row += 1) {
    for (let column = 0; left + column * cell < right; column += 1) {
      if ((row + column + wave + parity) % 2 !== 0) continue;
      circles.push(
        circleArea({ x: left + column * cell + radius, y: top + row * cell + radius }, radius),
      );
    }
  }
  return circles;
}

function playerParity(live, { radius }) {
  const cell = radius * 2;
  const column = Math.floor((live.player.x - live.arena.left) / cell);
  const row = Math.floor((live.player.y - live.arena.top) / cell);
  return (row + column) % 2;
}

function petals(live, { count, radius, distance }, wave) {
  const step = FULL_TURN / count;
  const start = angleBetween(live.boss, live.player) + (wave % 2) * (step / 2);
  const skipped = 1 + Math.floor(live.roll() * (count - 1));
  return Array.from({ length: count }, (unused, index) => index)
    .filter((index) => index !== skipped)
    .map((index) => circleArea(pointAt(live.boss, start + step * index, distance), radius))
    .filter((circle) => isInArena(circle.center, live.arena));
}

function mirrored(live, { radius }) {
  const center = arenaCenter(live.arena);
  const { x, y } = live.player;
  const flipped = { x: 2 * center.x - x, y: 2 * center.y - y };
  return [{ x, y }, { x: flipped.x, y }, { x, y: flipped.y }, flipped].map((point) =>
    circleArea(point, radius),
  );
}

const LAYOUTS = {
  mirror: (live, settings) => mirrored(live, settings),
  random: (live, settings) => randomCircles(live, settings),
  player: (live, settings) => aroundPlayer(live, settings),
  grid: (live, settings, wave, memory) => {
    memory.parity ??= playerParity(live, settings);
    return gridCircles(live, settings, wave, memory.parity);
  },
  petals: (live, settings, wave) => petals(live, settings, wave),
};

function plan(settings) {
  const memory = {};
  const layout = LAYOUTS[settings.layout];
  const steps = waveSteps(settings, (live, wave) =>
    strikeStep(settings.warnMs, layout(live, settings, wave, memory), settings.linger ?? null),
  );
  return { steps, durationMs: lastWaveEnd(settings) };
}

function aroundIsEscapable({ count, radius, distance }, hurtRadius) {
  const around = count - 1;
  if (around < 2) return true;
  const clearance = radius + hurtRadius;
  const halfGap = Math.PI / around;
  const gapIsWideEnough = distance * Math.sin(halfGap) >= clearance;
  const exitToRock = Math.sqrt(
    clearance ** 2 + distance ** 2 - 2 * clearance * distance * Math.cos(halfGap),
  );
  return gapIsWideEnough && exitToRock >= clearance;
}

export function randomEscapeDistance(radius, hurtRadius) {
  return (radius + hurtRadius + SAFE_MARGIN) / SAFE_REACH_RATIO;
}

const ESCAPE_DISTANCE = {
  random: ({ radius }, { hurtRadius }) => randomEscapeDistance(radius, hurtRadius),
  player: ({ radius }, { hurtRadius }) => radius + hurtRadius,
  grid: ({ radius }) => radius * 2,
  petals: ({ radius }, { hurtRadius }) => radius + hurtRadius,
  mirror: ({ radius }, { hurtRadius }) => 2 * (radius + hurtRadius),
};

function isEscapable(settings, limits) {
  const distance = ESCAPE_DISTANCE[settings.layout](settings, limits);
  if (distance > limits.reach(settings.warnMs)) return false;
  return settings.layout !== 'player' || aroundIsEscapable(settings, limits.hurtRadius);
}

export const scatter = { plan, isEscapable };
