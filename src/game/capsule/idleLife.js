import Phaser from 'phaser';
import { toWorld } from './machineView.js';
import { MACHINE_PARTS } from './machineGeometry.js';
import { AMBIENT_LOOPS, CAPSULE_MACHINE, DURATIONS } from '../ui/theme.js';

const FOREVER = -1;
const SWAY_EASE = 'Sine.easeInOut';
const CLOSED_EYE = 0.1;
const VERTICAL_REACH = 0.5;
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
  const lids = eyes.flatMap(({ eye, pupil }) => [eye, pupil]);
  const blink = () => {
    scene.tweens.killTweensOf(lids);
    lids.forEach((lid) => lid.setScale(1));
    scene.tweens.add({ targets: lids, scaleY: CLOSED_EYE, duration: blinkMs, yoyo: true });
  };
  scene.time.addEvent({ delay: AMBIENT_LOOPS.blinkEvery, loop: true, callback: blink });
  return blink;
}

function createGaze(scene, view, reach) {
  const lookAt = (point) =>
    view.eyes.forEach(({ center, pupil }) => {
      const eye = toWorld(view, center);
      const angle = Math.atan2(point.y - eye.y, point.x - eye.x);
      pupil.setPosition(
        center.x + Math.round(Math.cos(angle) * reach),
        center.y + Math.round(Math.sin(angle) * reach * VERTICAL_REACH),
      );
    });
  scene.input.on(Phaser.Input.Events.POINTER_MOVE, (pointer) =>
    lookAt({ x: pointer.worldX, y: pointer.worldY }),
  );
  return lookAt;
}

function createCrankCue(scene, cue, reduced) {
  const spin = reduced
    ? null
    : scene.tweens.add({
        targets: cue,
        rotation: { from: 0, to: Math.PI * 2 },
        duration: AMBIENT_LOOPS.crankCue,
        repeat: FOREVER,
      });
  return (visible) => {
    if (visible === cue.visible) return;
    cue.setVisible(visible).setAlpha(0);
    spin?.restart();
    if (visible) scene.tweens.add({ targets: cue, alpha: 1, duration: DURATIONS.medium });
  };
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
  const reduced = effects.isReduced();
  swayLanterns(scene, view.lanterns.hanging, rules.swayAngle);
  puffSmoke(scene, { view, effects, roll, count: rules.smokeCount });
  return {
    blink: blinkEyes(scene, view.eyes, rules.blinkMs),
    lookAt: createGaze(scene, view, rules.pupilReach),
    setSlotReady: createSlotGlow(scene, view.slot.glow),
    setCrankReady: createCrankCue(scene, view.crank.cue, reduced),
  };
}
