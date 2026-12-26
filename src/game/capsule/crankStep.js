import { FULL_TURN } from './crankRig.js';
import { CAPSULE_SOUNDS } from '../audio/soundEvents.js';
import { DURATIONS } from '../ui/theme.js';

const WINDUP = { angle: 0.35, onlyBefore: Math.PI / 4 };
const OVERSHOOT_ANGLE = 0.22;

export function turnCrank({ rig, view, tracker, timings, audio, reduced, lookAt, done }) {
  rig.hold();
  audio.play(CAPSULE_SOUNDS.gears);
  const from = rig.angle();
  const swing = { angle: from };
  const { knob } = view.crank;
  const spinMs = Math.max((timings.crankMs * (FULL_TURN - from)) / FULL_TURN, DURATIONS.fast);

  const swingTo = (angle, { duration, ease, onComplete }) =>
    tracker.tween({
      targets: swing,
      angle,
      duration,
      ease,
      onUpdate: () => {
        rig.pose(swing.angle);
        lookAt({ x: view.container.x + knob.x, y: view.container.y + knob.y });
      },
      onComplete,
    });

  const finish = () => {
    rig.reset();
    done();
  };
  const settle = () =>
    swingTo(FULL_TURN, {
      duration: timings.crankSettleMs,
      ease: 'Sine.easeInOut',
      onComplete: finish,
    });
  const spin = (ease) =>
    swingTo(FULL_TURN + OVERSHOOT_ANGLE, { duration: spinMs, ease, onComplete: settle });

  if (reduced) {
    swingTo(FULL_TURN, { duration: spinMs, ease: 'Sine.easeInOut', onComplete: finish });
    return;
  }
  if (from >= WINDUP.onlyBefore) {
    spin('Quad.easeOut');
    return;
  }
  swingTo(from - WINDUP.angle, {
    duration: timings.crankWindupMs,
    ease: 'Quad.easeOut',
    onComplete: () => spin('Cubic.easeInOut'),
  });
}
