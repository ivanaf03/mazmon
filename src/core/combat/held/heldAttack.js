import { multiplierOf, effectsWith } from './heldEffects.js';

const FLYING_SHAPES = Object.freeze(['projectile', 'stream']);

function turnRateOf(effects) {
  return effectsWith(effects, 'homing').reduce((total, { turnRate }) => total + turnRate, 0);
}

function guidedSettings({ shape, settings }, turnRate) {
  if (turnRate === 0 || !FLYING_SHAPES.includes(shape)) return settings;
  return { ...settings, homingTurnRate: (settings.homingTurnRate ?? 0) + turnRate };
}

export function heldAttack(attack, effects) {
  return {
    ...attack,
    range: Math.round(attack.range * multiplierOf(effects, 'reach')),
    settings: guidedSettings(attack, turnRateOf(effects)),
  };
}
