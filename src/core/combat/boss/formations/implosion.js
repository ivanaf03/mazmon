import { AREA_KINDS, circleArea } from '../areas.js';
import { SAFE_MARGIN, strikeStep } from './waves.js';

function closedRing(center, innerRadius, outerRadius) {
  return { kind: AREA_KINDS.ring, center, innerRadius, outerRadius, gapAngle: 0, gapHalfAngle: 0 };
}

function waveOf(settings, wave) {
  const { rings, thickness, safeRadius, stepMs, warnMs } = settings;
  const start = wave * settings.intervalMs;
  const memory = { center: null };
  const closing = Array.from({ length: rings }, (unused, index) => ({
    atMs: start + index * stepMs,
    build: (live) => {
      memory.center ??= { ...live.player };
      const inner = safeRadius + (rings - 1 - index) * thickness;
      const area = closedRing(memory.center, inner, inner + thickness);
      return strikeStep(warnMs, [area], settings.linger ?? null);
    },
  }));
  if (!settings.collapses) return closing;
  const collapse = {
    atMs: start + rings * stepMs,
    build: () => strikeStep(warnMs, [circleArea(memory.center, safeRadius)]),
  };
  return [...closing, collapse];
}

function plan(settings) {
  const steps = Array.from({ length: settings.waves }, (unused, wave) =>
    waveOf(settings, wave),
  ).flat();
  return { steps, durationMs: steps.at(-1).atMs + settings.warnMs };
}

function isEscapable(settings, { hurtRadius, reach }) {
  const { waves, intervalMs, rings, stepMs, warnMs, safeRadius, collapses, linger } = settings;
  const crossing = 2 * hurtRadius + SAFE_MARGIN;
  const spaced = waves === 1 || intervalMs >= (rings + 1) * stepMs + warnMs;
  const fits = safeRadius >= hurtRadius + SAFE_MARGIN;
  const leavesCore = !collapses || (!linger && crossing <= reach(stepMs));
  return spaced && fits && leavesCore;
}

export const implosion = { plan, isEscapable };
