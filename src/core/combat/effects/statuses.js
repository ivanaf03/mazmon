export const NO_STATUSES = Object.freeze({});
export const AILMENTS = Object.freeze(['burn', 'slow', 'stun', 'paralyze', 'weaken', 'rend']);

export function applyStatus(statuses, effect) {
  const { id, ...settings } = effect;
  return { ...statuses, [id]: { ...settings, elapsedMs: 0, ticksDealt: 0 } };
}

function ticksDue(status) {
  if (!status.tickMs) return 0;
  return Math.floor(Math.min(status.elapsedMs, status.durationMs) / status.tickMs);
}

function advanceStatus(status, delta) {
  const advanced = { ...status, elapsedMs: status.elapsedMs + delta };
  const due = ticksDue(advanced);
  const damage = (due - status.ticksDealt) * (status.power ?? 0);
  return { status: { ...advanced, ticksDealt: due }, damage };
}

export function updateStatuses(statuses, delta) {
  const next = {};
  let damage = 0;
  for (const [id, status] of Object.entries(statuses)) {
    const advanced = advanceStatus(status, delta);
    damage += advanced.damage;
    if (advanced.status.elapsedMs < advanced.status.durationMs) next[id] = advanced.status;
  }
  return { statuses: next, damage };
}

export function speedMultiplierOf(statuses) {
  return Object.values(statuses).reduce(
    (multiplier, status) => multiplier * (status.speedMultiplier ?? 1),
    1,
  );
}

export function isStunned(statuses) {
  return Boolean(statuses.stun ?? statuses.paralyze);
}

export function incomingDamageModifiers(statuses) {
  return Object.values(statuses)
    .filter((status) => status.damageTakenMultiplier !== undefined)
    .map((status) => ({ multiply: status.damageTakenMultiplier }));
}

export function outgoingDamageModifiers(statuses) {
  return Object.values(statuses)
    .filter((status) => status.damageMultiplier !== undefined)
    .map((status) => ({ multiply: status.damageMultiplier }));
}
