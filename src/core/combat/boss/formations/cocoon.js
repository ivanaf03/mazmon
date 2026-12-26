import { randomAngle } from '../arena.js';
import { radialAngles, radialIsDodgeable, shotsStep } from './radial.js';
import { STEP_KINDS } from './waves.js';

const DODGE_DISTANCE = 60;

function plan(settings, situation) {
  const { warnMs, holdMs, shellRatio, healRatio, volleys, volleyGapMs } = settings;
  const baseAngle = randomAngle(situation.roll);
  const spin = {
    atMs: 0,
    build: () => ({ kind: STEP_KINDS.cocoon, warnMs, holdMs, shellRatio, healRatio, areas: [] }),
  };
  const shots = Array.from({ length: volleys }, (unused, volley) => ({
    atMs: warnMs + volley * volleyGapMs,
    build: (live) =>
      shotsStep(
        settings,
        radialAngles(settings, { baseAngle, volley }).map((angle) => ({
          origin: { ...live.boss },
          angle,
        })),
      ),
  }));
  return { steps: [spin, ...shots], durationMs: warnMs + holdMs };
}

function isEscapable(settings, limits) {
  const { warnMs, holdMs, volleys, volleyGapMs } = settings;
  const shotsFit = volleys * volleyGapMs + warnMs <= holdMs + warnMs;
  return shotsFit && radialIsDodgeable(settings, DODGE_DISTANCE, limits);
}

export const cocoon = { plan, isEscapable };
