import { clampToArena, randomAngle } from '../arena.js';
import { circleArea } from '../areas.js';
import { radialAngles, radialIsDodgeable, shotsStep, spotsAround } from './radial.js';
import { SAFE_MARGIN, STEP_KINDS } from './waves.js';

const SETTLE_MS = 500;

function volleysMs({ volleys, volleyGapMs, warnMs }) {
  return warnMs + (volleys - 1) * volleyGapMs;
}

function hideAmong(live, settings, memory) {
  const spots = spotsAround(
    live.player,
    { count: settings.decoys + 1, distance: settings.distance },
    randomAngle(live.roll),
  ).map((spot) => clampToArena(spot, live.field));
  const chosen = Math.floor(live.roll() * spots.length);
  memory.boss = spots[chosen];
  memory.decoys = spots.filter((spot, index) => index !== chosen);
  memory.baseAngle = randomAngle(live.roll);
  return {
    kind: STEP_KINDS.clones,
    warnMs: settings.warnMs,
    destination: memory.boss,
    decoys: memory.decoys,
    lifeMs: volleysMs(settings) + SETTLE_MS,
    areas: spots.map((spot) => circleArea(spot, settings.landingRadius)),
  };
}

function volleyLaunches(settings, memory, volley) {
  const angles = radialAngles(settings, { baseAngle: memory.baseAngle, volley });
  const sources = [
    { origin: memory.boss },
    ...memory.decoys.map((origin, decoy) => ({ origin, decoy })),
  ];
  return sources.flatMap((source) => angles.map((angle) => ({ ...source, angle })));
}

function waveOf(settings, wave) {
  const start = wave * settings.intervalMs;
  const memory = { boss: null, decoys: [], baseAngle: 0 };
  const volleys = Array.from({ length: settings.volleys }, (unused, volley) => ({
    atMs: start + settings.warnMs + volley * settings.volleyGapMs,
    build: () => shotsStep(settings, volleyLaunches(settings, memory, volley)),
  }));
  return [{ atMs: start, build: (live) => hideAmong(live, settings, memory) }, ...volleys];
}

function plan(settings) {
  const steps = Array.from({ length: settings.waves }, (unused, wave) =>
    waveOf(settings, wave),
  ).flat();
  const lastStart = (settings.waves - 1) * settings.intervalMs;
  return { steps, durationMs: lastStart + settings.warnMs + volleysMs(settings) + SETTLE_MS };
}

function isEscapable(settings, limits) {
  const { waves, intervalMs, warnMs, landingRadius, distance } = settings;
  const spaced = waves === 1 || intervalMs >= warnMs + volleysMs(settings) + SETTLE_MS;
  const landingClear = distance >= landingRadius + limits.hurtRadius + SAFE_MARGIN;
  return spaced && landingClear && radialIsDodgeable(settings, distance, limits);
}

export const clones = { plan, isEscapable };
