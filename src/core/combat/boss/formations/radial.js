import { pointAt } from '../../geometry.js';
import { SAFE_MARGIN, SHOT_SPEED_LIMIT, STEP_KINDS, degreesToRadians } from './waves.js';

const FULL_TURN = Math.PI * 2;

export function radialAngles({ arms, turnDegrees }, { baseAngle, volley }) {
  const turn = degreesToRadians(turnDegrees);
  return Array.from(
    { length: arms },
    (unused, arm) => baseAngle + volley * turn + (FULL_TURN * arm) / arms,
  );
}

export function shotsStep({ warnMs, shot }, launches) {
  return { kind: STEP_KINDS.shots, warnMs, launches, shot, passesObstacles: false };
}

export function spotsAround(center, { count, distance }, firstAngle) {
  return Array.from({ length: count }, (unused, index) =>
    pointAt(center, firstAngle + (FULL_TURN * index) / count, distance),
  );
}

export function radialIsDodgeable({ arms, shot }, distance, { hurtRadius, slowestSpeed }) {
  const chord = 2 * distance * Math.sin(Math.PI / arms);
  const fits = chord >= 2 * (hurtRadius + shot.radius) + SAFE_MARGIN;
  return fits && shot.speed <= slowestSpeed * SHOT_SPEED_LIMIT;
}
