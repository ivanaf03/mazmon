function leadShotOf({ settings: { leadShot, ...settings }, ...attack }) {
  const { radius, powerMultiplier, matchesWeakness } = leadShot;
  return {
    ...attack,
    power: attack.power * powerMultiplier,
    matchesWeakness,
    settings: { ...settings, radius },
  };
}

export function volleyOf(attack) {
  const { count, leadShot } = attack.settings;
  const middle = Math.floor(count / 2);
  return Array.from({ length: count }, (unused, index) =>
    leadShot && index === middle ? leadShotOf(attack) : attack,
  );
}
