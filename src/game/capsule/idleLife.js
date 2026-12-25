import Phaser from 'phaser';
import { toWorld } from './machineView.js';
import { MACHINE_PARTS } from './machineGeometry.js';
import { AMBIENT_LOOPS, CAPSULE_MACHINE } from '../ui/theme.js';

const FOREVER = -1;
const SWAY_EASE = 'Sine.easeInOut';
const CLOSED_EYE = 0.1;
const GLOW_ALPHA = { low: 0.25, high: 0.8 };
const SMOKE_SOURCE = { x: MACHINE_PARTS.roof.width / 2, y: 0 };
const SMOKE_SPREAD = 6;

function swayLanterns(scene, lanterns, angle) {
  lanterns.forEach((lantern, index) => {
    lantern.setRotation(-angle);
    scene.tweens.add({
      targets: lantern,
      rotation: angle,
      duration: AMBIENT_LOOPS.lanternSway,
      delay: (index * AMBIENT_LOOPS.lanternSway) / lanterns.length,
      ease: SWAY_EASE,
      yoyo: true,
      repeat: FOREVER,
    });
  });
}

function blinkEyes(scene, eyes, blinkMs) {
  scene.time.addEvent({
    delay: AMBIENT_LOOPS.blinkEvery,
    loop: true,
    callback: () =>
      scene.tweens.add({
        targets: eyes.flatMap(({ eye, pupil }) => [eye, pupil]),
        scaleY: CLOSED_EYE,
        duration: blinkMs,
        yoyo: true,
      }),
  });
}

function followPointer(scene, view, reach) {
  scene.input.on(Phaser.Input.Events.POINTER_MOVE, (pointer) => {
    view.eyes.forEach(({ center, pupil }) => {
      const eye = toWorld(view, center);
      const angle = Math.atan2(pointer.worldY - eye.y, pointer.worldX - eye.x);
      pupil.setPosition(
        center.x + Math.round(Math.cos(angle) * reach),
        center.y + Math.round(Math.sin(angle) * reach),
      );
    });
  });
}

function puffSmoke(scene, { view, effects, roll, count }) {
  scene.time.addEvent({
    delay: AMBIENT_LOOPS.smokeEvery,
    loop: true,
    callback: () => {
      const source = toWorld(view, SMOKE_SOURCE);
      for (let index = 0; index < count; index += 1) {
        const x = source.x + (roll() - 0.5) * SMOKE_SPREAD;
        effects.puff({ x, y: source.y }, { color: CAPSULE_MACHINE.smoke });
      }
    },
  });
}

function createSlotGlow(scene, glow) {
  const pulse = scene.tweens.add({
    targets: glow,
    alpha: { from: GLOW_ALPHA.low, to: GLOW_ALPHA.high },
    duration: AMBIENT_LOOPS.slotGlow,
    ease: SWAY_EASE,
    yoyo: true,
    repeat: FOREVER,
    paused: true,
    persist: true,
  });
  let started = false;
  return (ready) => {
    if (!ready) {
      pulse.pause();
      glow.setAlpha(0);
      return;
    }
    if (started) pulse.resume();
    else pulse.play();
    started = true;
  };
}

export function startIdleLife(scene, { view, effects, roll, rules }) {
  swayLanterns(scene, view.lanterns.hanging, rules.swayAngle);
  blinkEyes(scene, view.eyes, rules.blinkMs);
  followPointer(scene, view, rules.pupilReach);
  puffSmoke(scene, { view, effects, roll, count: rules.smokeCount });
  return { setCoinsReady: createSlotGlow(scene, view.slot.glow) };
}
