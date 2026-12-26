const MINIMUM_POWER = 1;

export function scalePower(power, growth) {
  return Math.max(MINIMUM_POWER, Math.round(power * growth));
}

export function scaleEffect(effect, growth) {
  if (effect.power === undefined) return effect;
  return { ...effect, power: scalePower(effect.power, growth) };
}
