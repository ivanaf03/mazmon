import { LANTERN_FRAMES, MACHINE_PARTS as PARTS } from './machineGeometry.js';
import { CAPSULE_SOUNDS } from '../audio/soundEvents.js';
import { CAPSULE_MACHINE, DURATIONS } from '../ui/theme.js';

export const FULL_TURN = Math.PI * 2;

const POINTING_UP = -Math.PI / 2;
const SMALL_GEAR_RATIO = -1.75;
const NOTCH_TOLERANCE = 0.001;
const RING = { width: 2, visibleFrom: 0.15 };
const REFUSAL = { angle: 0.12, repeat: 2 };

function drawRing(ring, angle) {
  ring.clear();
  if (angle < RING.visibleFrom) return;
  const end = POINTING_UP + Math.min(angle, FULL_TURN);
  ring.lineStyle(RING.width, CAPSULE_MACHINE.crankRing).beginPath();
  ring.arc(0, 0, PARTS.crank.reach, POINTING_UP, end).strokePath();
}

function lightLanterns(lanterns, progress) {
  const litCount = Math.round(lanterns.length * progress);
  lanterns.forEach((lantern, index) =>
    lantern.setFrame(index < litCount ? LANTERN_FRAMES.pulsing : LANTERN_FRAMES.off),
  );
}

function poseCrank(view, angle) {
  const { arm, knob } = view.crank;
  const { x, y, length } = PARTS.crank;
  const direction = POINTING_UP + angle;
  arm.setRotation(direction);
  knob.setPosition(x + Math.cos(direction) * length, y + Math.sin(direction) * length);
  const [large, small] = view.gears;
  large.setRotation(angle);
  small.setRotation(angle * SMALL_GEAR_RATIO);
}

export function createCrankRig(scene, { view, notches, audio, reduced }) {
  const notchAngle = FULL_TURN / notches;
  let current = 0;
  let passed = 0;
  let motion = null;

  function pose(angle) {
    current = angle;
    poseCrank(view, angle);
    drawRing(view.crank.ring, angle);
    const reached = Math.min(notches, Math.floor(angle / notchAngle + NOTCH_TOLERANCE));
    if (reached <= passed) return;
    passed = reached;
    lightLanterns(view.lanterns.hanging, passed / notches);
    audio.play(CAPSULE_SOUNDS.crank);
  }

  function hold() {
    motion?.remove();
    motion = null;
  }

  function moveTo(angle, config) {
    hold();
    const swing = { angle: current };
    motion = scene.tweens.add({
      targets: swing,
      angle,
      duration: DURATIONS.fast,
      ...config,
      onUpdate: () => pose(swing.angle),
    });
  }

  function reset() {
    hold();
    passed = 0;
    lightLanterns(view.lanterns.hanging, 0);
    pose(0);
  }

  reset();
  return {
    angle: () => current,
    lockedAngle: () => passed * notchAngle,
    pose,
    hold,
    reset,
    settle: () => moveTo(passed * notchAngle, { ease: 'Back.easeOut' }),
    refuse() {
      if (reduced) return;
      reset();
      moveTo(REFUSAL.angle, {
        duration: DURATIONS.fast / 2,
        yoyo: true,
        repeat: REFUSAL.repeat,
        ease: 'Sine.easeInOut',
      });
    },
  };
}
