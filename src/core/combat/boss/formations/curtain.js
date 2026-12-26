import { SAFE_MARGIN, SHOT_SPEED_LIMIT, STEP_KINDS, lastWaveEnd, waveSteps } from './waves.js';

const SETTLE_MS = 600;
const SIDES = {
  left: { axis: 'y', angle: 0, origin: ({ left }, y) => ({ x: left, y }) },
  right: { axis: 'y', angle: Math.PI, origin: ({ right }, y) => ({ x: right, y }) },
  top: { axis: 'x', angle: Math.PI / 2, origin: ({ top }, x) => ({ x, y: top }) },
  bottom: { axis: 'x', angle: -Math.PI / 2, origin: ({ bottom }, x) => ({ x, y: bottom }) },
};
const SPANS = { x: ({ left, right }) => [left, right], y: ({ top, bottom }) => [top, bottom] };

function launchesFrom(live, side, { spacing, gapWidth, gapDrift }) {
  const [from, to] = SPANS[side.axis](live.field);
  const drift = (live.roll() * 2 - 1) * gapDrift;
  const half = gapWidth / 2;
  const gap = Math.min(to - half, Math.max(from + half, live.player[side.axis] + drift));
  const count = Math.floor((to - from) / spacing) + 1;
  return Array.from({ length: count }, (unused, index) => from + index * spacing)
    .filter((position) => Math.abs(position - gap) >= half)
    .map((position) => ({ origin: side.origin(live.field, position), angle: side.angle }));
}

function plan(settings, situation) {
  const names = settings.from ?? Object.keys(SIDES);
  const side = SIDES[names[Math.floor(situation.roll() * names.length)]];
  const steps = waveSteps(settings, (live) => ({
    kind: STEP_KINDS.shots,
    warnMs: settings.warnMs,
    launches: launchesFrom(live, side, settings),
    shot: settings.shot,
    passesObstacles: true,
  }));
  return { steps, durationMs: lastWaveEnd(settings) + SETTLE_MS };
}

function isEscapable(settings, { hurtRadius, reach, slowestSpeed }) {
  const { gapWidth, gapDrift, warnMs, intervalMs, waves, shot } = settings;
  const fits = gapWidth >= 2 * (hurtRadius + shot.radius) + SAFE_MARGIN;
  const reachesNext = waves === 1 || gapDrift <= reach(intervalMs);
  const dodgeable = shot.speed <= slowestSpeed * SHOT_SPEED_LIMIT;
  return fits && reachesNext && dodgeable && gapDrift <= reach(warnMs);
}

export const curtain = { plan, isEscapable };
