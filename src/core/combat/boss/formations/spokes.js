import { bandArea } from '../areas.js';
import { randomAngle, rayToEdge } from '../arena.js';
import { FOLLOW_RATIO, degreesToRadians, lastWaveEnd, strikeStep, waveSteps } from './waves.js';

const FULL_TURN = Math.PI * 2;
const MS_PER_SECOND = 1000;

function spokesFrom(live, { count, width }, startAngle) {
  return Array.from({ length: count }, (unused, index) => {
    const angle = startAngle + (FULL_TURN * index) / count;
    return bandArea({ ...live.boss }, rayToEdge(live.boss, angle, live.arena), width);
  });
}

function plan(settings, situation) {
  const turn = degreesToRadians(settings.turnDegrees);
  const firstAngle = randomAngle(situation.roll);
  const angleFor = (live, wave) => (turn > 0 ? firstAngle + wave * turn : randomAngle(live.roll));
  const steps = waveSteps(settings, (live, wave) =>
    strikeStep(
      settings.warnMs,
      spokesFrom(live, settings, angleFor(live, wave)),
      settings.linger ?? null,
    ),
  );
  return { steps, durationMs: lastWaveEnd(settings) };
}

function canFollow({ count, width, turnDegrees, intervalMs }, { hurtRadius, slowestSpeed }) {
  const roomyRadius = (count * (width + 2 * hurtRadius)) / FULL_TURN + hurtRadius;
  const turnPerSecond = (degreesToRadians(turnDegrees) * MS_PER_SECOND) / intervalMs;
  return roomyRadius * turnPerSecond <= slowestSpeed * FOLLOW_RATIO;
}

function isEscapable(settings, limits) {
  const { count, width, warnMs, intervalMs, waves } = settings;
  const { hurtRadius, reach } = limits;
  const isSweep = waves > 1 && intervalMs < warnMs;
  if (isSweep && !canFollow(settings, limits)) return false;
  if (count < 2) return width / 2 + hurtRadius <= reach(warnMs);
  return (width / 2 + hurtRadius) / Math.sin(Math.PI / count) <= reach(warnMs);
}

export const spokes = { plan, isEscapable };
