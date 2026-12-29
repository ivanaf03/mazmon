import { hasEffect } from './heldEffects.js';

export function createHeldMemory() {
  return { spent: new Set(), restingUntil: new Map(), elapsedMs: new Map(), counts: new Map() };
}

export function createHeldState({ effects, canEvolve, allies, canRetreat, memory }) {
  const { spent, restingUntil, elapsedMs, counts } = memory;
  const isRested = ({ id }, now) => now >= (restingUntil.get(id) ?? now);
  const has = (id) => hasEffect(effects, id) && !spent.has(id);
  const find = (id) => effects.find((effect) => effect.id === id);
  const countOf = (id) => counts.get(id) ?? 0;

  function wake(effect, now) {
    if (!isRested(effect, now)) return false;
    restingUntil.set(effect.id, now + (effect.restMs ?? 0));
    return true;
  }

  return {
    effects,
    canEvolve,
    allies,
    has,
    find,
    wake,
    countOf,
    spend: (id) => spent.add(id),
    tally: (id) => counts.set(id, countOf(id) + 1),
    clearTally: (id) => counts.delete(id),
    canEject: () => canRetreat && has('eject'),
    hasBarrier: (now) => has('barrier') && isRested(find('barrier'), now),
    ticks({ id, everyMs }, delta) {
      const elapsed = (elapsedMs.get(id) ?? 0) + delta;
      const isDue = elapsed >= everyMs;
      elapsedMs.set(id, isDue ? elapsed - everyMs : elapsed);
      return isDue;
    },
  };
}
