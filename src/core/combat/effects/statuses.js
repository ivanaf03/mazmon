export const NO_STATUSES = Object.freeze({});
export const AILMENTS = Object.freeze([
  'burn',
  'toxin',
  'slow',
  'freeze',
  'stun',
  'paralyze',
  'weaken',
  'rend',
  'webbed',
]);

const MINIMUM_TICK_DAMAGE = 1;

function pendingTickMs(status) {
  return status?.tickMs ? status.elapsedMs % status.tickMs : 0;
}

function stacksAfter(previous, { maxStacks }) {
  if (maxStacks === undefined) return {};
  return { stacks: Math.min(maxStacks, (previous?.stacks ?? 0) + 1) };
}

export function applyStatus(statuses, effect) {
  const { id, ...settings } = effect;
  const previous = statuses[id];
  const elapsedMs = pendingTickMs(previous);
  const status = {
    ...settings,
    ...stacksAfter(previous, settings),
    durationMs: settings.durationMs + elapsedMs,
    elapsedMs,
    ticksDealt: 0,
  };
  return { ...statuses, [id]: status };
}

function isSaturated({ stacks, maxStacks }) {
  return maxStacks !== undefined && stacks >= maxStacks;
}

function tickDamage({ power = 0, stacks, maxStacks }) {
  if (maxStacks === undefined) return power;
  return Math.max(MINIMUM_TICK_DAMAGE, Math.round((power * stacks) / maxStacks));
}

function ticksDue(status) {
  if (!status.tickMs) return 0;
  return Math.floor(Math.min(status.elapsedMs, status.durationMs) / status.tickMs);
}

function advanceStatus(status, delta) {
  const advanced = { ...status, elapsedMs: status.elapsedMs + delta };
  const due = ticksDue(advanced);
  const damage = (due - status.ticksDealt) * tickDamage(status);
  return { status: { ...advanced, ticksDealt: due }, damage };
}

export function updateStatuses(statuses, delta) {
  const next = {};
  let damage = 0;
  let ruptured = false;
  for (const [id, status] of Object.entries(statuses)) {
    if (isSaturated(status)) {
      damage += Math.round(status.power * status.burstMultiplier);
      ruptured = true;
      continue;
    }
    const advanced = advanceStatus(status, delta);
    damage += advanced.damage;
    if (advanced.status.elapsedMs < advanced.status.durationMs) next[id] = advanced.status;
  }
  return { statuses: next, damage, ruptured };
}

export function speedMultiplierOf(statuses) {
  return Object.values(statuses).reduce(
    (multiplier, status) => multiplier * (status.speedMultiplier ?? 1),
    1,
  );
}

export function isStunned(statuses) {
  return Boolean(statuses.stun ?? statuses.paralyze ?? statuses.freeze);
}

function modifiersFrom(statuses, field) {
  return Object.values(statuses)
    .filter((status) => status[field] !== undefined)
    .map((status) => ({ multiply: status[field] }));
}

export function vulnerabilityModifiers(statuses) {
  return modifiersFrom(statuses, 'vulnerabilityMultiplier');
}

export function incomingDamageModifiers(statuses) {
  return [...modifiersFrom(statuses, 'damageTakenMultiplier'), ...vulnerabilityModifiers(statuses)];
}

export function outgoingDamageModifiers(statuses) {
  return modifiersFrom(statuses, 'damageMultiplier');
}
