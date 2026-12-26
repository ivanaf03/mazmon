import { distanceBetween } from '../combat/geometry.js';
import { directionBetween } from '../movement/direction.js';

const MS_PER_SECOND = 1000;

function approach(position, shot) {
  const direction = { x: Math.cos(shot.angle), y: Math.sin(shot.angle) };
  const offset = { x: position.x - shot.x, y: position.y - shot.y };
  const ahead = direction.x * offset.x + direction.y * offset.y;
  return {
    shot,
    direction,
    etaMs: (ahead / shot.speed) * MS_PER_SECOND,
    miss: direction.x * offset.y - direction.y * offset.x,
  };
}

export function incomingShots(position, shots, { hurtRadius, horizonMs }) {
  return shots
    .map((shot) => approach(position, shot))
    .filter(({ etaMs }) => etaMs > 0 && etaMs <= horizonMs)
    .filter(({ shot, miss }) => Math.abs(miss) <= hurtRadius + shot.radius)
    .sort((first, second) => first.etaMs - second.etaMs);
}

export function sidesteps({ direction, miss }) {
  const side = miss < 0 ? -1 : 1;
  const nearest = { x: -direction.y * side, y: direction.x * side };
  return [nearest, { x: -nearest.x, y: -nearest.y }];
}

export function areaAround(position, areas, hurtRadius) {
  return areas.find((area) => distanceBetween(area.center, position) <= area.radius + hurtRadius);
}

export function waysOut({ center }, position) {
  const away = directionBetween(center, position);
  if (away.x === 0 && away.y === 0) return waysOut({ center }, { x: center.x + 1, y: center.y });
  return [away, { x: -away.y, y: away.x }, { x: away.y, y: -away.x }, { x: -away.x, y: -away.y }];
}
