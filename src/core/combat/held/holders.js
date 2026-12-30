const MINIMUM_AMOUNT = 1;

export const HOLDERS = Object.freeze({ attacker: 'attacker', target: 'target' });

export function grownAmount({ amount }, { combatant }) {
  return Math.max(MINIMUM_AMOUNT, Math.round(amount * combatant.growth));
}

export function isElite({ isBoss, isGuardian, isRival }) {
  return Boolean(isBoss || isGuardian || isRival);
}

export function isEnemyHit({ attacker }) {
  return attacker !== null;
}
