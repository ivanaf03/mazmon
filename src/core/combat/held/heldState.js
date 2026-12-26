import { hasEffect } from './heldEffects.js';

export function createHeldMemory() {
  return { spent: new Set(), restingUntil: new Map(), elapsedMs: new Map() };
}

export function createHeldState({ effects, canEvolve, memory }) {
  const { spent, restingUntil, elapsedMs } = memory;

  return {
    effects,
    canEvolve,
    has: (id) => hasEffect(effects, id) && !spent.has(id),
    spend: (id) => spent.add(id),
    wake({ id, restMs = 0 }, now) {
      if (now < (restingUntil.get(id) ?? now)) return false;
      restingUntil.set(id, now + restMs);
      return true;
    },
    ticks({ id, everyMs }, delta) {
      const elapsed = (elapsedMs.get(id) ?? 0) + delta;
      const isDue = elapsed >= everyMs;
      elapsedMs.set(id, isDue ? elapsed - everyMs : elapsed);
      return isDue;
    },
  };
}
