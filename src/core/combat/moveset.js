export function movesFor(pokemon, attackForType, rules) {
  const cooldownMultiplier = pokemon.types.length === 1 ? rules.singleTypeCooldownMultiplier : 1;
  return pokemon.types.map((type) => {
    const attack = attackForType(type);
    return { attack, cooldownMs: Math.round(attack.cooldownMs * cooldownMultiplier) };
  });
}
