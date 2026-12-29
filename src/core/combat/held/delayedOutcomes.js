export function createDelayedOutcomes(applyOutcome) {
  let waiting = [];

  return {
    add(outcome) {
      waiting.push({ outcome, remainingMs: outcome.delayMs });
    },
    update(delta) {
      const aged = waiting.map(({ outcome, remainingMs }) => ({
        outcome,
        remainingMs: remainingMs - delta,
      }));
      waiting = aged.filter(({ remainingMs }) => remainingMs > 0);
      aged
        .filter(({ remainingMs }) => remainingMs <= 0)
        .forEach(({ outcome }) => applyOutcome(outcome));
    },
  };
}
