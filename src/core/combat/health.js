export function createHealth(max, minimum = 0) {
  return { current: max, max, minimum, invulnerableUntil: 0 };
}

export function takeDamage(health, amount) {
  return { ...health, current: Math.max(health.minimum, health.current - amount) };
}

export function healHealth(health, amount) {
  return { ...health, current: Math.min(health.max, health.current + amount) };
}

export function withCurrentHealth(health, current) {
  return { ...health, current: Math.min(health.max, Math.max(health.minimum, current)) };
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
