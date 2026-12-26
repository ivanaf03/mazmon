import { pointAwayFrom, randomAngle } from '../arena.js';
import { teleportStep } from './ambush.js';
import { radialAngles, shotsStep } from './radial.js';
import { randomCircles, randomEscapeDistance } from './scatter.js';
import { SHOT_SPEED_LIMIT, strikeStep } from './waves.js';

const SETTLE_MS = 400;

function volleySteps(settings, { start, memory }) {
  return Array.from({ length: settings.volleys }, (unused, volley) => ({
    atMs: start + volley * settings.volleyGapMs,
    build: () =>
      shotsStep(
        settings,
        radialAngles(settings, { baseAngle: memory.baseAngle, volley }).map((angle) => ({
          origin: memory.destination,
          angle,
        })),
      ),
  }));
}

function burstStep(settings, start) {
  const { count, radius } = settings.burst;
  return {
    atMs: start + settings.warnMs,
    build: (live) =>
      strikeStep(settings.warnMs, randomCircles(live, { count, radius, warnMs: settings.warnMs })),
  };
}

function waveOf(settings, wave) {
  const start = wave * settings.intervalMs;
  const memory = { destination: null, baseAngle: 0 };
  const teleport = {
    atMs: start,
    build: (live) => {
      memory.destination = pointAwayFrom(
        {
          avoid: live.player,
          minimumDistance: live.teleportDistance,
          arena: live.field,
          attempts: live.attempts,
        },
        live.roll,
      );
      memory.baseAngle = randomAngle(live.roll);
      return teleportStep(settings.warnMs, memory.destination, settings.landingRadius);
    },
  };
  const bursts = settings.burst ? [burstStep(settings, start)] : [];
  return [teleport, ...volleySteps(settings, { start, memory }), ...bursts];
}

function plan(settings) {
  const steps = Array.from({ length: settings.waves }, (unused, wave) =>
    waveOf(settings, wave),
  ).flat();
  const lastVolley =
    (settings.waves - 1) * settings.intervalMs + (settings.volleys - 1) * settings.volleyGapMs;
  const lastBurst = settings.burst
    ? (settings.waves - 1) * settings.intervalMs + settings.warnMs * 2
    : 0;
  return { steps, durationMs: Math.max(lastVolley + settings.warnMs, lastBurst) + SETTLE_MS };
}

function isEscapable(settings, { hurtRadius, reach, slowestSpeed }) {
  const { waves, intervalMs, warnMs, volleys, volleyGapMs, landingRadius, shot, burst } = settings;
  const spaced = waves === 1 || intervalMs >= warnMs + volleys * volleyGapMs;
  const dodgeable = shot.speed <= slowestSpeed * SHOT_SPEED_LIMIT;
  const burstClear = !burst || randomEscapeDistance(burst.radius, hurtRadius) <= reach(warnMs);
  return spaced && dodgeable && burstClear && landingRadius + hurtRadius <= reach(warnMs);
}

export const spiral = { plan, isEscapable };
