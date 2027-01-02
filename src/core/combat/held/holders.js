const MINIMUM_AMOUNT = 1;

export const HOLDERS = Object.freeze({ attacker: 'attacker', target: 'target' });

export const BLUNDER_TALLIES = Object.freeze({ pending: 'blunderPending', armed: 'blunderArmed' });

export function healthPortion({ healthRatio }, { combatant }) {
  return Math.max(MINIMUM_AMOUNT, Math.round(combatant.health.max * healthRatio));
}

export function isElite({ isBoss, isGuardian, isRival }) {
  return Boolean(isBoss || isGuardian || isRival);
}

export function isEnemyHit({ attacker }) {
  return attacker !== null;
}
