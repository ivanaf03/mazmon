import { insertCoin } from './coinStep.js';
import { turnCrank } from './crankStep.js';
import { machineParts, toWorld, trayBallPoint } from './machineView.js';
import {
  BALL_KINDS,
  BALL_SIZE,
  DROPPING_BALL,
  MACHINE_PARTS as PARTS,
  RARITY_BALLS,
  ballFrame,
} from './machineGeometry.js';
import { PULL_STEPS, ascendingStep } from '../../core/meta/pullFlow.js';
import { CAPSULE_SOUNDS, capsuleMelody } from '../audio/soundEvents.js';
import { CAPSULE_MACHINE, DURATIONS } from '../ui/theme.js';

const DROP_HEIGHT = 18;
const HALF = 2;
const LIGHT = { start: 0.6, peak: 0.9, rest: 0.55, openGrow: 1.4 };
const JOLT = { distance: 1, repeat: 2 };
const WOBBLE = { angle: 0.4, ease: 'Sine.easeInOut' };
const RISE_FLASH_RADIUS = 10;
const FIRST_KIND = BALL_KINDS[0];

export function ballKindAt({ pull, pulse, pulses }) {
  const finalStep = BALL_KINDS.indexOf(RARITY_BALLS[pull.pokemon.rarity]);
  return BALL_KINDS[ascendingStep(finalStep, { pulse, pulses })];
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
  const { ball } = view.tray;
  const rest = trayBallPoint();
  ball.setFrame(ballFrame(FIRST_KIND, 'closed')).setRotation(0).setVisible(true);
  const landing = reduced
    ? { from: { y: rest.y, alpha: 0 }, to: { alpha: 1 }, ease: 'Sine.easeOut' }
    : { from: { y: rest.y - DROP_HEIGHT, alpha: 1 }, to: { y: rest.y }, ease: 'Bounce.easeOut' };
  ball.setPosition(rest.x, landing.from.y).setAlpha(landing.from.alpha);
  tracker.tween({
    targets: ball,
    ...landing.to,
    duration: timings.dropMs / HALF,
    ease: landing.ease,
    onComplete: () => joltMachine(context),
  });
}

function dropBall(context) {
  const { view, tracker, timings, audio, lookAt } = context;
  lookAt(toWorld(view, PARTS.trayRest));
  const { piled, falling } = view.balls;
  const source = piled[DROPPING_BALL];
  source.setVisible(false);
  falling.setPosition(source.x, source.y).setRotation(source.rotation).setVisible(true);
  audio.play(CAPSULE_SOUNDS.rolling);
  tracker.tween({
    targets: falling,
    y: PARTS.glass.y + PARTS.glass.height + BALL_SIZE.height,
    rotation: 0,
    duration: timings.dropMs / HALF,
    ease: 'Quad.easeIn',
    onComplete: () => {
      falling.setVisible(false);
      landInTray(context);
    },
  });
}

function glow(context, { color, scale }) {
  const { view, tracker, timings, revealsRarity, done } = context;
  const { light } = view.tray;
  light.setTint(color).setScale(LIGHT.start).setAlpha(0);
  tracker.tween({
    targets: light,
    alpha: LIGHT.peak,
    scale,
    duration: timings.pulseMs / HALF,
    ease: 'Sine.easeOut',
    yoyo: !revealsRarity,
    onComplete: () => tracker.delay(timings.pulseGapMs, done),
  });
}

function settleBall(context) {
  const { view, effects, pull, revealsRarity } = context;
  const { ball } = view.tray;
  const kind = ballKindAt(context);
  const hasRisen = kind !== ballKindAt({ ...context, pulse: context.pulse - 1 });
  ball.setRotation(0).setFrame(ballFrame(kind, revealsRarity ? 'lit' : 'closed'));
  if (hasRisen) {
    const color = CAPSULE_MACHINE.neutralLight;
    effects.flash(toWorld(view, ball), { color, radius: RISE_FLASH_RADIUS });
  }
  if (revealsRarity) context.showRarity(context);
  const scale = revealsRarity ? pull.rule.lightScale : 1;
  glow(context, { color: revealsRarity ? pull.color : CAPSULE_MACHINE.neutralLight, scale });
}

function shakeBall(context) {
  const { view, tracker, timings, audio, reduced } = context;
  audio.play(CAPSULE_SOUNDS.pulse);
  if (reduced) {
    settleBall(context);
    return;
  }
  tracker.tween({
    targets: view.tray.ball,
    rotation: [0, WOBBLE.angle, -WOBBLE.angle, 0],
    interpolation: 'linear',
    duration: timings.pulseMs,
    ease: WOBBLE.ease,
    onComplete: () => settleBall(context),
  });
}

function openBall(context) {
  const { view, tracker, timings, audio, effects, pull, done } = context;
  const { ball, light } = view.tray;
  ball.setFrame(ballFrame(RARITY_BALLS[pull.pokemon.rarity], 'open'));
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
  [PULL_STEPS.drop]: dropBall,
  [PULL_STEPS.pulse]: shakeBall,
  [PULL_STEPS.open]: openBall,
});

export const REVEAL_LIGHT = LIGHT;
