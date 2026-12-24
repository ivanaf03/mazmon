export function applyModifiers(value, modifiers) {
  return modifiers.reduce(
    (current, { add = 0, multiply = 1 }) => (current + add) * multiply,
    value,
  );
}

export function applyModifiersAndRound(value, modifiers) {
  return Math.round(applyModifiers(value, modifiers));
}
