export const PULL_STEPS = Object.freeze({
  idle: 'idle',
  coin: 'coin',
  ready: 'ready',
  crank: 'crank',
  drop: 'drop',
  pulse: 'pulse',
  open: 'open',
  reveal: 'reveal',
});

export const PRESS_ACTIONS = Object.freeze({
  insert: 'insert',
  turn: 'turn',
  skip: 'skip',
  close: 'close',
});

const ORDER = [
  PULL_STEPS.coin,
  PULL_STEPS.ready,
  PULL_STEPS.crank,
  PULL_STEPS.drop,
  PULL_STEPS.pulse,
  PULL_STEPS.open,
  PULL_STEPS.reveal,
];

const ACTION_WHILE_WAITING = {
  [PULL_STEPS.idle]: PRESS_ACTIONS.insert,
  [PULL_STEPS.ready]: PRESS_ACTIONS.turn,
  [PULL_STEPS.reveal]: PRESS_ACTIONS.close,
};

const isWaiting = (flow) => flow.step in ACTION_WHILE_WAITING;

export function createPullFlow() {
  return { step: PULL_STEPS.idle, pulse: 0 };
}

export function pressActionOf(flow) {
  return ACTION_WHILE_WAITING[flow.step] ?? PRESS_ACTIONS.skip;
}

export function insertCoinFlow(flow) {
  return flow.step === PULL_STEPS.idle ? { step: PULL_STEPS.coin, pulse: 0 } : flow;
}

export function turnCrankFlow(flow) {
  return flow.step === PULL_STEPS.ready ? { step: PULL_STEPS.crank, pulse: 0 } : flow;
}

export function closeFlow(flow) {
  return flow.step === PULL_STEPS.reveal ? createPullFlow() : flow;
}

export function advanceFlow(flow, pulses) {
  if (isWaiting(flow)) return flow;
  if (flow.step === PULL_STEPS.pulse && flow.pulse < pulses)
    return { ...flow, pulse: flow.pulse + 1 };
  const next = ORDER[ORDER.indexOf(flow.step) + 1];
  return { step: next, pulse: next === PULL_STEPS.pulse ? 1 : flow.pulse };
}

export function skipFlow(flow, pulses) {
  if (isWaiting(flow)) return flow;
  if (flow.step === PULL_STEPS.coin) return { step: PULL_STEPS.ready, pulse: 0 };
  return { step: PULL_STEPS.reveal, pulse: pulses };
}

export function holdsCoin(flow) {
  return flow.step === PULL_STEPS.coin || flow.step === PULL_STEPS.ready;
}

export function isRarityShown(flow, pulses) {
  if (flow.step === PULL_STEPS.open || flow.step === PULL_STEPS.reveal) return true;
  return flow.step === PULL_STEPS.pulse && flow.pulse >= pulses;
}

export function ascendingStep(finalStep, { pulse, pulses }) {
  return Math.round((finalStep * Math.max(0, pulse)) / pulses);
}
