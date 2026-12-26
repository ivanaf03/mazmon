import { angleBetween } from '../../../movement/direction.js';
import { pointAt } from '../../geometry.js';
import { circleArea } from '../areas.js';
import { clampToArena, pointAwayFrom, randomAngle } from '../arena.js';
import { lastWaveEnd, strikeStep, waveSteps } from './waves.js';

const WANDER_TURN = Math.PI / 2;
const CHASE_RATIO = 0.8;
const MS_PER_SECOND = 1000;

function placeRoamers(live, { count }) {
  return Array.from({ length: count }, () => ({
    position: pointAwayFrom(
      {
        avoid: live.player,
        minimumDistance: live.teleportDistance,
        arena: live.field,
        attempts: live.attempts,
      },
      live.roll,
    ),
    angle: randomAngle(live.roll),
  }));
}

function advance(live, roamer, { stride, homes }) {
  const angle = homes
    ? angleBetween(roamer.position, live.player)
    : roamer.angle + (live.roll() * 2 - 1) * WANDER_TURN;
  const wanted = pointAt(roamer.position, angle, stride);
  const position = clampToArena(wanted, live.field);
  const isBlocked = position.x !== wanted.x || position.y !== wanted.y;
  return { position, angle: isBlocked ? angle + Math.PI : angle };
}

function plan(settings) {
  const memory = { roamers: null };
  const steps = waveSteps(settings, (live) => {
    memory.roamers = memory.roamers
      ? memory.roamers.map((roamer) => advance(live, roamer, settings))
      : placeRoamers(live, settings);
    const areas = memory.roamers.map(({ position }) => circleArea(position, settings.radius));
    return strikeStep(settings.warnMs, areas, settings.linger ?? null);
  });
  return { steps, durationMs: lastWaveEnd(settings) };
}

function isEscapable(settings, { hurtRadius, reach, slowestSpeed }) {
  const { radius, stride, homes, intervalMs, warnMs } = settings;
  const outrun = (stride * MS_PER_SECOND) / intervalMs <= slowestSpeed * CHASE_RATIO;
  return (!homes || outrun) && radius + hurtRadius <= reach(warnMs);
}

export const roamers = { plan, isEscapable };
