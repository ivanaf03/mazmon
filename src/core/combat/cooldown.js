export function createCooldown() {
  return { readyAt: 0 };
}

export function isCooldownReady(cooldown, now) {
  return now >= cooldown.readyAt;
}

export function startCooldown(cooldown, now, duration) {
  return { ...cooldown, readyAt: now + duration };
}
