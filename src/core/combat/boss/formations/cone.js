import { angleBetween } from '../../../movement/direction.js';
import { sectorArea } from '../areas.js';
import { degreesToRadians, lastWaveEnd, strikeStep, waveSteps } from './waves.js';

const FULL_TURN = Math.PI * 2;

function conesFrom(live, { count, angleDegrees, range }) {
  const aimed = angleBetween(live.boss, live.player);
  const halfAngle = degreesToRadians(angleDegrees) / 2;
  return Array.from({ length: count }, (unused, index) =>
    sectorArea({ ...live.boss }, { angle: aimed + (FULL_TURN * index) / count, halfAngle, range }),
  );
}

function plan(settings) {
  const steps = waveSteps(settings, (live) =>
    strikeStep(settings.warnMs, conesFrom(live, settings)),
  );
  return { steps, durationMs: lastWaveEnd(settings) };
}

function isEscapable({ count, angleDegrees, range, warnMs }, { hurtRadius, reach }) {
  const halfAngle = degreesToRadians(angleDegrees) / 2;
  const leavesGaps = count * angleDegrees < 360;
  return leavesGaps && range * halfAngle + hurtRadius <= reach(warnMs);
}

export const cone = { plan, isEscapable };
