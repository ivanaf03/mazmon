export const MATCHUPS = Object.freeze({
  effective: 'effective',
  neutral: 'neutral',
  resisted: 'resisted',
});

function countShared(typeList, defenderTypes) {
  return defenderTypes.filter((type) => typeList.includes(type)).length;
}

export function matchupOf(chart, attackType, defenderTypes) {
  const matchup = chart[attackType];
  if (!matchup) throw new Error(`Unknown attack type ${attackType}`);

  const strengths = countShared(matchup.strongAgainst, defenderTypes);
  const weaknesses = countShared(matchup.weakAgainst, defenderTypes);
  if (strengths > weaknesses) return MATCHUPS.effective;
  if (strengths < weaknesses) return MATCHUPS.resisted;
  return MATCHUPS.neutral;
}

export function weaknessOf(chart, defenderTypes, fallbackType) {
  const isEffective = (type) => matchupOf(chart, type, defenderTypes) === MATCHUPS.effective;
  return Object.keys(chart).find(isEffective) ?? fallbackType;
}
