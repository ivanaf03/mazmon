import { AREA_KINDS } from '../areas.js';
import { STEP_KINDS, canReachGap, degreesToRadians, gapToward } from './waves.js';

const MS_PER_SECOND = 1000;
const COIN_FLIP = 0.5;

export function travelMs({ innerRadius, maxRadius, speed }) {
  return ((maxRadius - innerRadius) / speed) * MS_PER_SECOND;
}

export function ringAround(center, settings, gapAngle) {
  return {
    kind: AREA_KINDS.ring,
    center: { ...center },
    innerRadius: settings.innerRadius,
    outerRadius: settings.maxRadius,
    gapAngle,
    gapHalfAngle: degreesToRadians(settings.gapDegrees) / 2,
  };
}

export function waveStep(settings, ring) {
  return {
    kind: STEP_KINDS.wave,
    warnMs: settings.warnMs,
    areas: [ring],
    speed: settings.speed,
    thickness: settings.thickness,
  };
}

function ringSteps(settings, wave) {
  const gapHalfAngle = degreesToRadians(settings.gapDegrees) / 2;
  const shift = degreesToRadians(settings.gapShiftDegrees);
  const memory = { gapAngle: 0 };
  return Array.from({ length: settings.count }, (unused, index) => ({
    atMs: wave * settings.intervalMs + index * settings.spacingMs,
    build: (live) => {
      const direction = live.roll() < COIN_FLIP ? -1 : 1;
      memory.gapAngle =
        index === 0
          ? gapToward(
              live.boss,
              live.player,
              { gapHalfAngle, hurtRadius: live.hurtRadius },
              live.roll,
            )
          : memory.gapAngle + direction * shift;
      return waveStep(settings, ringAround(live.boss, settings, memory.gapAngle));
    },
  }));
}

function plan(settings) {
  const steps = Array.from({ length: settings.waves }, (unused, wave) =>
    ringSteps(settings, wave),
  ).flat();
  const lastStart =
    (settings.waves - 1) * settings.intervalMs + (settings.count - 1) * settings.spacingMs;
  return { steps, durationMs: lastStart + settings.warnMs + travelMs(settings) };
}

function isEscapable(settings, limits) {
  const gapHalfAngle = degreesToRadians(settings.gapDegrees) / 2;
  const shift = degreesToRadians(settings.gapShiftDegrees);
  const shiftReachable = shift <= limits.slowestSpeed / settings.speed;
  return shiftReachable && canReachGap(gapHalfAngle, limits, settings.warnMs);
}

export const ring = { plan, isEscapable };
