import {
  PULL_STEPS,
  advanceFlow,
  createPullFlow,
  isRarityShown,
  skipFlow,
  startFlow,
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
      revealsRarity: isRarityShown(flow, pulses),
      done: () => {
        if (flow === current) enter(advanceFlow(flow, pulses));
      },
    });
  }

  return {
    flow: () => flow,
    isIdle: () => flow.step === PULL_STEPS.idle,
    start(newPull) {
      pull = newPull;
      enter(startFlow(flow));
    },
    skip: () => enter(skipFlow(flow, pulses), { skipped: true }),
  };
}
