export function createHealth(max) {
  return { current: max, max, invulnerableUntil: 0 };
}

export function takeDamage(health, amount) {
  return { ...health, current: Math.max(0, health.current - amount) };
}

export function isDead(health) {
  return health.current === 0;
}

export function isInvulnerable(health, now) {
  return now < health.invulnerableUntil;
}

export function takeHit(health, amount, now, invulnerableDuration) {
  if (isInvulnerable(health, now)) return { health, landed: false };
  const damaged = takeDamage(health, amount);
  return { health: { ...damaged, invulnerableUntil: now + invulnerableDuration }, landed: true };
}
