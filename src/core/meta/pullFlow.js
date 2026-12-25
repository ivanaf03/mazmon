export const PULL_STEPS = Object.freeze({
  idle: 'idle',
  coin: 'coin',
  crank: 'crank',
  drop: 'drop',
  pulse: 'pulse',
  open: 'open',
  reveal: 'reveal',
});

export const PRESS_ACTIONS = Object.freeze({ start: 'start', skip: 'skip', close: 'close' });

const ORDER = [
  PULL_STEPS.coin,
  PULL_STEPS.crank,
  PULL_STEPS.drop,
  PULL_STEPS.pulse,
  PULL_STEPS.open,
  PULL_STEPS.reveal,
];

export function createPullFlow() {
  return { step: PULL_STEPS.idle, pulse: 0 };
}

export function pressActionOf(flow) {
  if (flow.step === PULL_STEPS.idle) return PRESS_ACTIONS.start;
  if (flow.step === PULL_STEPS.reveal) return PRESS_ACTIONS.close;
  return PRESS_ACTIONS.skip;
}

export function startFlow(flow) {
  if (flow.step !== PULL_STEPS.idle) return flow;
  return { step: PULL_STEPS.coin, pulse: 0 };
}

export function advanceFlow(flow, pulses) {
  if (flow.step === PULL_STEPS.idle || flow.step === PULL_STEPS.reveal) return flow;
  if (flow.step === PULL_STEPS.pulse && flow.pulse < pulses)
    return { ...flow, pulse: flow.pulse + 1 };
  const next = ORDER[ORDER.indexOf(flow.step) + 1];
  return { step: next, pulse: next === PULL_STEPS.pulse ? 1 : flow.pulse };
}

export function skipFlow(flow, pulses) {
  if (flow.step === PULL_STEPS.idle) return flow;
  if (flow.step === PULL_STEPS.reveal) return createPullFlow();
  return { step: PULL_STEPS.reveal, pulse: pulses };
}

export function isRarityShown(flow, pulses) {
  if (flow.step === PULL_STEPS.open || flow.step === PULL_STEPS.reveal) return true;
  return flow.step === PULL_STEPS.pulse && flow.pulse >= pulses;
}
