import { angleBetween } from '../../../movement/direction.js';
import { pointAt } from '../../geometry.js';
import { circleArea } from '../areas.js';
import { isInArena } from '../arena.js';
import { degreesToRadians, inOrder, strikeStep } from './waves.js';

const COMFORT_RATIO = 0.5;

function lineAngles(live, { lines, spreadDegrees }) {
  const aimed = angleBetween(live.boss, live.player);
  if (lines === 1) return [aimed];
  const spread = degreesToRadians(spreadDegrees);
  const gaps = spreadDegrees === 360 ? lines : lines - 1;
  return Array.from(
    { length: lines },
    (unused, line) => aimed - spread / 2 + (spread * line) / gaps,
  );
}

function waveOf(settings, wave) {
  const memory = { origin: null, angles: [] };
  return Array.from({ length: settings.length }, (unused, index) => ({
    atMs: wave * settings.intervalMs + index * settings.stepMs,
    build: (live) => {
      if (index === 0)
        Object.assign(memory, { origin: { ...live.boss }, angles: lineAngles(live, settings) });
      const areas = memory.angles
        .map((angle) => pointAt(memory.origin, angle, settings.spacing * (index + 1)))
        .filter((point) => isInArena(point, live.arena))
        .map((point) => circleArea(point, settings.radius));
      return strikeStep(settings.warnMs, areas, settings.linger ?? null);
    },
  }));
}

function plan(settings) {
  const waves = Array.from({ length: settings.waves }, (unused, wave) => waveOf(settings, wave));
  const steps = inOrder(waves.flat());
  return { steps, durationMs: steps.at(-1).atMs + settings.warnMs };
}

function isEscapable({ radius, warnMs }, { hurtRadius, reach }) {
  return radius + hurtRadius <= reach(warnMs) * COMFORT_RATIO;
}

export const creep = { plan, isEscapable };
