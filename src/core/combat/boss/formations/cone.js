import { angleBetween } from '../../../movement/direction.js';
import { sectorArea } from '../areas.js';
import {
  FOLLOW_RATIO,
  SAFE_MARGIN,
  degreesToRadians,
  lastWaveEnd,
  strikeStep,
  waveSteps,
} from './waves.js';

const FULL_TURN = Math.PI * 2;
const MS_PER_SECOND = 1000;

function conesFrom(live, { count, angleDegrees, range }, aimed) {
  const halfAngle = degreesToRadians(angleDegrees) / 2;
  return Array.from({ length: count }, (unused, index) =>
    sectorArea({ ...live.boss }, { angle: aimed + (FULL_TURN * index) / count, halfAngle, range }),
  );
}

function plan(settings) {
  const turn = degreesToRadians(settings.turnDegrees ?? 0);
  const memory = { angle: null };
  const steps = waveSteps(settings, (live, wave) => {
    const toPlayer = angleBetween(live.boss, live.player);
    memory.angle ??= toPlayer;
    const aimed = turn > 0 ? memory.angle + wave * turn : toPlayer;
    return strikeStep(settings.warnMs, conesFrom(live, settings, aimed), settings.linger ?? null);
  });
  return { steps, durationMs: lastWaveEnd(settings) };
}

function canFollow(settings, { hurtRadius, slowestSpeed }) {
  const { count, angleDegrees, turnDegrees = 0, intervalMs, warnMs } = settings;
  if (turnDegrees === 0 || intervalMs >= warnMs) return true;
  const gapAngle = FULL_TURN / count - degreesToRadians(angleDegrees);
  const roomyRadius = (2 * hurtRadius + SAFE_MARGIN) / gapAngle;
  const turnPerSecond = (degreesToRadians(turnDegrees) * MS_PER_SECOND) / intervalMs;
  return roomyRadius * turnPerSecond <= slowestSpeed * FOLLOW_RATIO;
}

function isEscapable(settings, limits) {
  const { count, angleDegrees, range, warnMs } = settings;
  const { hurtRadius, reach } = limits;
  const halfAngle = degreesToRadians(angleDegrees) / 2;
  const leavesGaps = count * angleDegrees < 360 && canFollow(settings, limits);
  return leavesGaps && range * halfAngle + hurtRadius <= reach(warnMs);
}

export const cone = { plan, isEscapable };
