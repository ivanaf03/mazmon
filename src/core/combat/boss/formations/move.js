import { STEP_KINDS } from './waves.js';

export function planMove({ warnMs, repeat, repeatGapMs }) {
  const spacingMs = warnMs + repeatGapMs;
  const steps = Array.from({ length: repeat }, (unused, index) => ({
    atMs: index * spacingMs,
    build: (live) => ({ kind: STEP_KINDS.move, warnMs, aim: { ...live.player }, areas: [] }),
  }));
  return { steps, durationMs: (repeat - 1) * spacingMs + warnMs };
}
