import { AILMENTS } from '../effects/statuses.js';
import {
  effectsWith,
  hasEffect,
  inflictedDurationMultiplier,
  multiplierOf,
} from './heldEffects.js';

const FLYING_SHAPES = Object.freeze(['projectile', 'stream']);
const OPEN_PATH = 'pass';

function totalOf(effects, id, field) {
  return effectsWith(effects, id).reduce((total, effect) => total + effect[field], 0);
}

function flightSettings({ shape, settings }, effects) {
  if (!FLYING_SHAPES.includes(shape)) return settings;
  const turnRate = totalOf(effects, 'homing', 'turnRate');
  const extraPierce = totalOf(effects, 'pierce', 'extra');
  return {
    ...settings,
    homingTurnRate: (settings.homingTurnRate ?? 0) + turnRate,
    pierce: (settings.pierce ?? 0) + extraPierce,
  };
}

function lastingEffects(attackEffects, multiplier) {
  if (multiplier === 1) return attackEffects;
  return attackEffects.map((effect) =>
    AILMENTS.includes(effect.id)
      ? { ...effect, durationMs: Math.round(effect.durationMs * multiplier) }
      : effect,
  );
}

export function heldAttack(attack, effects) {
  return {
    ...attack,
    range: Math.round(attack.range * multiplierOf(effects, 'reach')),
    obstacles: hasEffect(effects, 'phasing') ? OPEN_PATH : attack.obstacles,
    matchesWeakness: attack.matchesWeakness || hasEffect(effects, 'weaknessType'),
    effects: lastingEffects(attack.effects, inflictedDurationMultiplier(effects)),
    settings: flightSettings(attack, effects),
  };
}
