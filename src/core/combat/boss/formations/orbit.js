import { pointAt } from '../../geometry.js';
import { circleArea } from '../areas.js';
import { randomAngle } from '../arena.js';
import { SAFE_MARGIN, degreesToRadians, lastWaveEnd, strikeStep, waveSteps } from './waves.js';

const FULL_TURN = Math.PI * 2;

function ringOfCircles(center, { count, radius, distance }, { ring, angle }) {
  return Array.from({ length: count }, (unused, index) =>
    circleArea(pointAt(center, angle + (FULL_TURN * index) / count, distance * ring), radius),
  );
}

function plan(settings, situation) {
  const memory = { center: null };
  const firstAngle = randomAngle(situation.roll);
  const turn = degreesToRadians(settings.turnDegrees);
  const steps = waveSteps(settings, (live, wave) => {
    memory.center ??= { ...live.boss };
    const areas = Array.from({ length: settings.rings }, (unused, index) => {
      const direction = index % 2 === 0 ? 1 : -1;
      const angle = firstAngle + direction * wave * turn;
      return ringOfCircles(memory.center, settings, { ring: index + 1, angle });
    }).flat();
    return strikeStep(settings.warnMs, areas);
  });
  return { steps, durationMs: lastWaveEnd(settings) };
}

function isEscapable({ count, radius, distance, warnMs }, { hurtRadius, reach }) {
  const clearance = radius + hurtRadius;
  const chord = 2 * distance * Math.sin(Math.PI / count);
  return chord >= 2 * clearance + SAFE_MARGIN && clearance <= reach(warnMs);
}

export const orbit = { plan, isEscapable };
