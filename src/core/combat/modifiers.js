export function executeModifiers({ execute }, { current, max }) {
  if (!execute || current > max * execute.healthRatio) return [];
  return [{ multiply: execute.damageMultiplier }];
}

export function applyModifiers(value, modifiers) {
  return modifiers.reduce(
    (current, { add = 0, multiply = 1 }) => (current + add) * multiply,
    value,
  );
}
