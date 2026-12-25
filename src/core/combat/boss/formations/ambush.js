import { angleBetween } from '../../../movement/direction.js';
import { distanceBetween, pointAt } from '../../geometry.js';
import { circleArea, sectorArea } from '../areas.js';
import { clampToArena, findPoint, randomAngle } from '../arena.js';
import { SAFE_MARGIN, STEP_KINDS, degreesToRadians, strikeStep } from './waves.js';

export function teleportStep(warnMs, destination, landingRadius) {
  return {
    kind: STEP_KINDS.teleport,
    warnMs,
    destination,
    areas: [circleArea(destination, landingRadius)],
  };
}

function landingNear(live, { distance, landingRadius }) {
  const clearance = landingRadius + live.hurtRadius + SAFE_MARGIN;
  return findPoint({
    attempts: live.attempts,
    propose: () => clampToArena(pointAt(live.player, randomAngle(live.roll), distance), live.field),
    isValid: (point) => distanceBetween(point, live.player) >= clearance,
    fallback: clampToArena(
      pointAt(live.player, angleBetween(live.player, live.boss), distance),
      live.field,
    ),
  });
}

function slashAt(live, { slashRange, slashDegrees, warnMs }) {
  const halfAngle = degreesToRadians(slashDegrees) / 2;
  const angle = angleBetween(live.boss, live.player);
  return strikeStep(warnMs, [
    sectorArea({ ...live.boss }, { angle, halfAngle, range: slashRange }),
  ]);
}

function plan(settings) {
  const steps = Array.from({ length: settings.waves }, (unused, wave) => {
    const start = wave * settings.intervalMs;
    return [
      {
        atMs: start,
        build: (live) =>
          teleportStep(settings.warnMs, landingNear(live, settings), settings.landingRadius),
      },
      { atMs: start + settings.warnMs, build: (live) => slashAt(live, settings) },
    ];
  }).flat();
  return { steps, durationMs: (settings.waves - 1) * settings.intervalMs + settings.warnMs * 2 };
}

function isEscapable(settings, { hurtRadius, reach }) {
  const { waves, intervalMs, warnMs, landingRadius, distance, slashRange } = settings;
  const spaced = waves === 1 || intervalMs >= warnMs * 2;
  const landingClear = distance >= landingRadius + hurtRadius + SAFE_MARGIN;
  const outrunsSlash = slashRange + hurtRadius <= reach(warnMs);
  return spaced && landingClear && outrunsSlash && landingRadius + hurtRadius <= reach(warnMs);
}

export const ambush = { plan, isEscapable };
