import { clampToArena, randomAngle } from '../arena.js';
import { teleportStep } from './ambush.js';
import { ringAround, travelMs, waveStep } from './ring.js';
import { canReachGap, degreesToRadians } from './waves.js';

function waveOf(settings, wave) {
  const atMs = wave * settings.intervalMs;
  const memory = { destination: null };
  return [
    {
      atMs,
      build: (live) => {
        memory.destination = clampToArena(live.player, live.field);
        return teleportStep(settings.warnMs, memory.destination, settings.landingRadius);
      },
    },
    {
      atMs,
      build: (live) =>
        waveStep(settings, ringAround(memory.destination, settings, randomAngle(live.roll))),
    },
  ];
}

function plan(settings) {
  const steps = Array.from({ length: settings.waves }, (unused, wave) =>
    waveOf(settings, wave),
  ).flat();
  const lastStart = (settings.waves - 1) * settings.intervalMs;
  return { steps, durationMs: lastStart + settings.warnMs + travelMs(settings) };
}

function isEscapable(settings, limits) {
  const { waves, intervalMs, warnMs, landingRadius, gapDegrees } = settings;
  const spaced = waves === 1 || intervalMs >= warnMs + travelMs(settings) / 2;
  const leavesLanding = landingRadius + limits.hurtRadius <= limits.reach(warnMs);
  return spaced && leavesLanding && canReachGap(degreesToRadians(gapDegrees) / 2, limits, warnMs);
}

export const leap = { plan, isEscapable };
