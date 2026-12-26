import { angleBetween } from '../../../movement/direction.js';
import { bandArea } from '../areas.js';
import { rayToEdge } from '../arena.js';
import { STEP_KINDS } from './waves.js';

const EDGE_TOLERANCE = 1;
const COMFORT_RATIO = 0.5;

function bounce(angle, point, { left, right }) {
  const onSide = point.x - left < EDGE_TOLERANCE || right - point.x < EDGE_TOLERANCE;
  return onSide ? Math.PI - angle : -angle;
}

function pathFrom(live, bounces) {
  const legs = [];
  let from = { ...live.boss };
  let angle = angleBetween(live.boss, live.player);
  for (let leg = 0; leg <= bounces; leg += 1) {
    const to = rayToEdge(from, angle, live.field);
    legs.push({ from, to });
    angle = bounce(angle, to, live.field);
    from = to;
  }
  return legs;
}

function waveOf(settings, wave) {
  const memory = { legs: [] };
  return Array.from({ length: settings.bounces + 1 }, (unused, leg) => ({
    atMs: wave * settings.intervalMs,
    build: (live) => {
      if (leg === 0) memory.legs = pathFrom(live, settings.bounces);
      const { from, to } = memory.legs[leg];
      return {
        kind: STEP_KINDS.dash,
        warnMs: settings.warnMs + leg * settings.dashMs,
        destination: to,
        dashMs: settings.dashMs,
        areas: [bandArea(from, to, settings.width)],
        linger: settings.linger ?? null,
      };
    },
  }));
}

function legsMs({ bounces, dashMs }) {
  return (bounces + 1) * dashMs;
}

function plan(settings) {
  const steps = Array.from({ length: settings.waves }, (unused, wave) =>
    waveOf(settings, wave),
  ).flat();
  const lastStart = (settings.waves - 1) * settings.intervalMs;
  return { steps, durationMs: lastStart + settings.warnMs + legsMs(settings) };
}

function isEscapable(settings, { hurtRadius, reach }) {
  const { waves, intervalMs, warnMs, width } = settings;
  const spaced = waves === 1 || intervalMs >= warnMs + legsMs(settings);
  return spaced && width / 2 + hurtRadius <= reach(warnMs) * COMFORT_RATIO;
}

export const ricochet = { plan, isEscapable };
