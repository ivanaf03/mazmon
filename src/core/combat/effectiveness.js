function countShared(typeList, defenderTypes) {
  return defenderTypes.filter((type) => typeList.includes(type)).length;
}

export function getEffectiveness(rules, attackType, defenderTypes) {
  const matchup = rules.chart[attackType];
  if (!matchup) throw new Error(`Unknown attack type ${attackType}`);

  const strengths = countShared(matchup.strongAgainst, defenderTypes);
  const weaknesses = countShared(matchup.weakAgainst, defenderTypes);
  if (strengths > weaknesses) return rules.multipliers.effective;
  if (strengths < weaknesses) return rules.multipliers.resisted;
  return rules.multipliers.neutral;
}
