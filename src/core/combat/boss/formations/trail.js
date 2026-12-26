import { circleArea } from '../areas.js';
import { lastWaveEnd, strikeStep, waveSteps } from './waves.js';

function plan(settings) {
  const steps = waveSteps(settings, (live) =>
    strikeStep(
      settings.warnMs,
      [circleArea({ ...live.player }, settings.radius)],
      settings.linger ?? null,
    ),
  );
  return { steps, durationMs: lastWaveEnd(settings) };
}

function isEscapable({ radius, warnMs }, { hurtRadius, reach }) {
  return radius + hurtRadius <= reach(warnMs);
}

export const trail = { plan, isEscapable };
