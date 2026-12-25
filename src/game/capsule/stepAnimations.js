import { machineParts, setCrankRotation, toWorld } from './machineView.js';
import {
  DROPPING_LANTERN,
  LANTERN_FRAMES,
  LANTERN_SIZE,
  MACHINE_PARTS as PARTS,
} from './machineGeometry.js';
import { PULL_STEPS } from '../../core/meta/pullFlow.js';
import { CAPSULE_SOUNDS, capsuleMelody } from '../audio/soundEvents.js';
import { CAPSULE_MACHINE, DURATIONS } from '../ui/theme.js';

const FULL_TURN = Math.PI * 2;
const COIN_START_OFFSET = 22;
const DROP_HEIGHT = 18;
const HALF = 2;
const LIGHT = { start: 0.6, peak: 0.9, rest: 0.55, openGrow: 1.4 };
const JOLT = { distance: 1, repeat: 2 };

export function nextFullTurn(rotation) {
  return Math.ceil((rotation + Number.EPSILON) / FULL_TURN) * FULL_TURN;
}

function insertCoin({ view, tracker, timings, audio, done }) {
  const { coin, center } = view.slot;
  coin
    .setPosition(center.x + COIN_START_OFFSET, center.y)
    .setAlpha(1)
    .setVisible(true);
  audio.play(CAPSULE_SOUNDS.coin);
  tracker.tween({
    targets: coin,
    x: center.x,
    duration: timings.coinMs,
    ease: 'Quad.easeIn',
    onComplete: () => {
      coin.setVisible(false);
      done();
    },
  });
}

function turnCrank({ view, tracker, timings, audio, done }) {
  const { crank } = view;
  audio.play(CAPSULE_SOUNDS.crank);
  audio.play(CAPSULE_SOUNDS.gears);
  tracker.tween({
    targets: crank,
    rotation: nextFullTurn(crank.rotation),
    duration: timings.crankMs,
    ease: 'Cubic.easeInOut',
    onUpdate: () => setCrankRotation(view, crank.rotation),
    onComplete: done,
  });
}

function joltMachine({ view, tracker, reduced, done }) {
  if (reduced) {
    done();
    return;
  }
  tracker.tween({
    targets: machineParts(view),
    x: `+=${JOLT.distance}`,
    duration: DURATIONS.fast,
    yoyo: true,
    repeat: JOLT.repeat,
    onComplete: done,
  });
}

function landInTray(context) {
  const { view, tracker, timings, reduced } = context;
  const { lantern } = view.tray;
  const rest = PARTS.trayRest;
  lantern.setFrame(LANTERN_FRAMES.off).setVisible(true);
  const landing = reduced
    ? { from: { y: rest.y, alpha: 0 }, to: { alpha: 1 }, ease: 'Sine.easeOut' }
    : { from: { y: rest.y - DROP_HEIGHT, alpha: 1 }, to: { y: rest.y }, ease: 'Bounce.easeOut' };
  lantern.setPosition(rest.x, landing.from.y).setAlpha(landing.from.alpha);
  tracker.tween({
    targets: lantern,
    ...landing.to,
    duration: timings.dropMs / HALF,
    ease: landing.ease,
    onComplete: () => joltMachine(context),
  });
}

function dropLantern(context) {
  const { view, tracker, timings, audio } = context;
  const { hanging, falling } = view.lanterns;
  const source = hanging[DROPPING_LANTERN];
  source.setVisible(false);
  falling.setPosition(source.x, source.y).setRotation(source.rotation).setVisible(true);
  audio.play(CAPSULE_SOUNDS.rolling);
  tracker.tween({
    targets: falling,
    y: PARTS.glass.y + PARTS.glass.height + LANTERN_SIZE.height,
    rotation: 0,
    duration: timings.dropMs / HALF,
    ease: 'Quad.easeIn',
    onComplete: () => {
      falling.setVisible(false);
      landInTray(context);
    },
  });
}

function pulseLantern(context) {
  const { view, tracker, timings, audio, pull, revealsRarity, done } = context;
  const { lantern, light } = view.tray;
  const scale = revealsRarity ? pull.rule.lightScale : 1;
  lantern.setFrame(revealsRarity ? LANTERN_FRAMES.lit : LANTERN_FRAMES.pulsing);
  light.setTint(revealsRarity ? pull.color : CAPSULE_MACHINE.neutralLight);
  light.setScale(LIGHT.start).setAlpha(0);
  audio.play(CAPSULE_SOUNDS.pulse);
  if (revealsRarity) context.showRarity(context);
  tracker.tween({
    targets: light,
    alpha: LIGHT.peak,
    scale,
    duration: timings.pulseMs / HALF,
    ease: 'Sine.easeOut',
    yoyo: !revealsRarity,
    onComplete: () => {
      if (!revealsRarity) lantern.setFrame(LANTERN_FRAMES.off);
      tracker.delay(timings.pulseGapMs, done);
    },
  });
}

function openLantern(context) {
  const { view, tracker, timings, audio, effects, pull, done } = context;
  const { lantern, light } = view.tray;
  lantern.setFrame(LANTERN_FRAMES.open);
  audio.play(CAPSULE_SOUNDS.open);
  audio.play(capsuleMelody(pull.pokemon.rarity), { steadyPitch: true });
  pull.melodyPlayed = true;
  effects.burst(toWorld(view, light), { color: pull.color, count: pull.rule.sparks });
  tracker.tween({
    targets: light,
    scale: pull.rule.lightScale * LIGHT.openGrow,
    alpha: { from: 1, to: LIGHT.rest },
    duration: timings.openMs,
    ease: 'Sine.easeOut',
    onComplete: done,
  });
}

export const STEP_ANIMATIONS = Object.freeze({
  [PULL_STEPS.coin]: insertCoin,
  [PULL_STEPS.crank]: turnCrank,
  [PULL_STEPS.drop]: dropLantern,
  [PULL_STEPS.pulse]: pulseLantern,
  [PULL_STEPS.open]: openLantern,
});

export const REVEAL_LIGHT = LIGHT;
