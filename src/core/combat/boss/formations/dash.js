import { angleBetween } from '../../../movement/direction.js';
import { bandArea, circleArea } from '../areas.js';
import { rayToEdge } from '../arena.js';
import { STEP_KINDS, lastWaveEnd, waveSteps } from './waves.js';

function dashStep(live, { width, impactRadius, maxLength, dashMs, warnMs, linger = null }) {
  const angle = angleBetween(live.boss, live.player);
  const destination = rayToEdge(live.boss, angle, live.field, maxLength);
  return {
    kind: STEP_KINDS.dash,
    warnMs,
    destination,
    dashMs,
    areas: [bandArea({ ...live.boss }, destination, width), circleArea(destination, impactRadius)],
    linger,
  };
}

function plan(settings) {
  const steps = waveSteps(settings, (live) => dashStep(live, settings));
  return { steps, durationMs: lastWaveEnd(settings) + settings.dashMs };
}

function isEscapable(
  { width, impactRadius, warnMs, intervalMs, waves, dashMs },
  { hurtRadius, reach },
) {
  const spaced = waves === 1 || intervalMs >= warnMs + dashMs;
  return spaced && Math.max(width / 2, impactRadius) + hurtRadius <= reach(warnMs);
}

export const dash = { plan, isEscapable };
