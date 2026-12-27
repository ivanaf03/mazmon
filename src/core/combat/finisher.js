const NO_STREAK = Object.freeze({ count: 0, lastAt: 0 });

function countUse(streak, { windowMs = Infinity }, now) {
  return now - streak.lastAt <= windowMs ? streak.count + 1 : 1;
}

export function finisherAttack({ finisher, ...attack }) {
  return {
    ...attack,
    power: finisher.power,
    matchesWeakness: finisher.matchesWeakness,
    effects: [...attack.effects, ...finisher.effects],
    settings: { ...attack.settings, ...finisher.settings },
  };
}

export function nextUse({ attack, streak = NO_STREAK }, now) {
  const { finisher } = attack;
  if (!finisher) return { attack, streak };
  const count = countUse(streak, finisher, now);
  if (count < finisher.every) return { attack, streak: { count, lastAt: now } };
  return { attack: finisherAttack(attack), streak: NO_STREAK };
}
