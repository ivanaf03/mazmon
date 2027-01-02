import {
  advanceFlow,
  closeFlow,
  createPullFlow,
  insertCoinFlow,
  isRarityShown,
  skipFlow,
  turnCrankFlow,
} from '../../core/meta/pullFlow.js';
import { STEP_ANIMATIONS } from './stepAnimations.js';

function createTracker(scene) {
  const items = [];
  return {
    tween(config) {
      const tween = scene.tweens.add(config);
      items.push(tween);
      return tween;
    },
    delay(delayMs, callback) {
      const timer = scene.time.delayedCall(delayMs, callback);
      items.push(timer);
      return timer;
    },
    stop: () => items.forEach((item) => item.remove()),
  };
}

export function createPullDirector(scene, { pulses, context, onStep }) {
  let flow = createPullFlow();
  let tracker = null;
  let pull = null;

  function enter(next, { skipped = false } = {}) {
    if (next === flow) return;
    tracker?.stop();
    tracker = createTracker(scene);
    flow = next;
    onStep(flow, { pull, skipped, tracker });
    const animate = STEP_ANIMATIONS[flow.step];
    if (!animate) return;
    const current = flow;
    animate({
      ...context,
      tracker,
      pull,
      pulse: flow.pulse,
      pulses,
      revealsRarity: isRarityShown(flow, pulses),
      done: () => {
        if (flow === current) enter(advanceFlow(flow, pulses));
      },
    });
  }

  return {
    flow: () => flow,
    isIn: (step) => flow.step === step,
    insertCoin: () => enter(insertCoinFlow(flow)),
    turnCrank(newPull) {
      pull = newPull;
      enter(turnCrankFlow(flow));
    },
    close: () => enter(closeFlow(flow)),
    skip: () => enter(skipFlow(flow, pulses), { skipped: true }),
  };
}
