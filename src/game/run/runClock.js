export const RUN_CLOCK_KEY = 'runClock';

export function createRunClock(startMs) {
  let elapsed = startMs;
  return {
    now: () => elapsed,
    advance(delta) {
      elapsed += delta;
    },
  };
}
