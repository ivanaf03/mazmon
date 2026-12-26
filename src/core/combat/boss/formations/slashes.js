import { pointAt } from '../../geometry.js';
import { bandArea } from '../areas.js';
import { clampToArena, randomAngle, rayToEdge } from '../arena.js';
import { STEP_KINDS, lastWaveEnd, strikeStep, waveSteps } from './waves.js';

const HALF_TURN = Math.PI;

function slashThrough(live, angle, { width, length }) {
  const endToward = (direction) =>
    length
      ? pointAt(live.player, direction, length / 2)
      : rayToEdge(clampToArena(live.player, live.field), direction, live.field);
  return bandArea(endToward(angle + HALF_TURN), endToward(angle), width);
}

function crossing(live, settings) {
  const first = randomAngle(live.roll);
  return Array.from({ length: settings.count }, (unused, index) =>
    slashThrough(live, first + (HALF_TURN * index) / settings.count, settings),
  );
}

function diveAlong(area, { warnMs, diveMs }) {
  return {
    kind: STEP_KINDS.dash,
    warnMs,
    from: area.start,
    destination: area.end,
    dashMs: diveMs,
    areas: [area],
    linger: null,
  };
}

function plan(settings) {
  const steps = waveSteps(settings, (live) => {
    const areas = crossing(live, settings);
    return settings.diveMs ? diveAlong(areas[0], settings) : strikeStep(settings.warnMs, areas);
  });
  return { steps, durationMs: lastWaveEnd(settings) + (settings.diveMs ?? 0) };
}

function isEscapable({ count, width, warnMs, diveMs, intervalMs }, { hurtRadius, reach }) {
  const divesAlone = !diveMs || (count === 1 && intervalMs >= diveMs);
  const wedge = Math.sin(HALF_TURN / (2 * count));
  return divesAlone && (width / 2 + hurtRadius) / wedge <= reach(warnMs);
}

export const slashes = { plan, isEscapable };
