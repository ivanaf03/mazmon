const MINIMUM_ALIVE = 1;

export function createHealth(max, minimum = 0) {
  return { current: max, max, minimum, invulnerableUntil: 0 };
}

export function takeDamage(health, amount) {
  return { ...health, current: Math.max(health.minimum, health.current - amount) };
}

export function healHealth(health, amount) {
  return { ...health, current: Math.min(health.max, health.current + amount) };
}

export function resizeHealth(health, max) {
  if (isDead(health)) return { ...health, max };
  const current = Math.max(MINIMUM_ALIVE, Math.round((health.current / health.max) * max));
  return { ...health, max, current };
}

export function cappedHit(amount, health, maxRatio) {
  return Math.min(amount, Math.ceil(health.max * maxRatio));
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
