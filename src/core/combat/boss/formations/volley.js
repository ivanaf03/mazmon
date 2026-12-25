import { angleBetween } from '../../../movement/direction.js';
import { signedAngleGap } from '../../geometry.js';
import {
  SHOT_SPEED_LIMIT,
  STEP_KINDS,
  canReachGap,
  degreesToRadians,
  gapToward,
  lastWaveEnd,
  waveSteps,
} from './waves.js';

const SETTLE_MS = 300;

function fanAngles(live, settings) {
  const aimed = angleBetween(live.boss, live.player);
  const spread = degreesToRadians(settings.spreadDegrees);
  const gapHalfAngle = degreesToRadians(settings.gapDegrees) / 2;
  const gapAngle = gapToward(
    live.boss,
    live.player,
    { gapHalfAngle, hurtRadius: live.hurtRadius },
    live.roll,
  );
  const step = settings.count > 1 ? spread / (settings.count - 1) : 0;
  return Array.from(
    { length: settings.count },
    (unused, index) => aimed - spread / 2 + step * index,
  ).filter((angle) => Math.abs(signedAngleGap(gapAngle, angle)) > gapHalfAngle);
}

function plan(settings) {
  const steps = waveSteps(settings, (live) => ({
    kind: STEP_KINDS.shots,
    warnMs: settings.warnMs,
    origin: { ...live.boss },
    angles: fanAngles(live, settings),
    shot: settings.shot,
    passesObstacles: settings.passesObstacles,
  }));
  return { steps, durationMs: lastWaveEnd(settings) + SETTLE_MS };
}

function isEscapable(settings, limits) {
  const gapHalfAngle = degreesToRadians(settings.gapDegrees) / 2;
  const dodgeable = settings.shot.speed <= limits.slowestSpeed * SHOT_SPEED_LIMIT;
  return dodgeable && canReachGap(gapHalfAngle, limits, settings.warnMs);
}

export const volley = { plan, isEscapable };
