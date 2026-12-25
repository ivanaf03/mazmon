import { bandArea } from '../areas.js';
import { randomAngle, rayToEdge } from '../arena.js';
import { degreesToRadians, lastWaveEnd, strikeStep, waveSteps } from './waves.js';

const FULL_TURN = Math.PI * 2;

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
    strikeStep(settings.warnMs, spokesFrom(live, settings, angleFor(live, wave))),
  );
  return { steps, durationMs: lastWaveEnd(settings) };
}

function isEscapable({ count, width, warnMs }, { hurtRadius, reach }) {
  if (count < 2) return width / 2 + hurtRadius <= reach(warnMs);
  return (width / 2 + hurtRadius) / Math.sin(Math.PI / count) <= reach(warnMs);
}

export const spokes = { plan, isEscapable };
