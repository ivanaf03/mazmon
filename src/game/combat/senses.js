const ENEMY_TEAM = 'enemy';

export function createSenses({ attacks, fighters, now, roll }) {
  let dangers = null;
  let seenAt = null;

  return {
    now,
    roll,
    dangers() {
      if (seenAt !== now()) {
        seenAt = now();
        dangers = attacks.dangersFor(ENEMY_TEAM);
      }
      return dangers;
    },
    alliesOf: (actor) =>
      fighters.team(ENEMY_TEAM).filter((ally) => ally.actor !== actor && !ally.isDecoy),
  };
}
