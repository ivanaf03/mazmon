import { SOUND_EVENTS } from '../../audio/soundEvents.js';
import { flashCamera } from '../../effects/cameraEffects.js';
import { DURATIONS, FEEDBACK_COLORS, FILLS } from '../../ui/theme.js';
import { EASES, FOREVER, PACES, gatherThreads, hop, impact, tremble } from './gestures.js';

const THREADS = {
  few: { count: 12, radius: 90 },
  many: { count: 60, radius: 120 },
};
const TREMBLE = { faint: 1, strong: 3 };
const DRIFT_HEIGHT = 8;
const LOOMING_SCALE = 1.1;
const BLINK = { alpha: 0.15, repeat: 3 };
const STEPPED = { ease: 'Stepped', easeParams: [3] };
const GLITCH = { faint: 6, strong: 18, stretch: 1.25 };

function celebrate({ performer, effects, color }) {
  performer.playThenIdle('attack');
  effects.reward(performer.spot, color);
}

function blink({ scene, performer, effects }) {
  if (effects.isReduced()) return;
  scene.tweens.add({
    targets: performer.body,
    alpha: BLINK.alpha,
    duration: DURATIONS.fast,
    yoyo: true,
    repeat: BLINK.repeat,
  });
}

function drift(stage) {
  const { scene, performer } = stage;
  performer.loop('idle');
  scene.tweens.add({
    targets: performer.body,
    y: performer.spot.y - DRIFT_HEIGHT,
    duration: DURATIONS.slow * 2,
    ease: EASES.float,
    yoyo: true,
    repeat: FOREVER,
  });
  return gatherThreads(stage, THREADS.few);
}

function greet({ performer, effects, color }) {
  performer.playThenIdle('hurt');
  effects.reward(performer.spot, color);
}

function remember(stage) {
  stage.performer.loop('idle');
  return gatherThreads(stage, THREADS.few);
}

function grieve(stage) {
  stage.performer.tint(FEEDBACK_COLORS.matchups.resisted);
  return remember(stage);
}

function spark(stage) {
  impact(stage);
  stage.performer.loop('charge');
  stage.effects.reward(stage.performer.spot, stage.color);
  return gatherThreads(stage, THREADS.many);
}

function bloom(stage) {
  celebrate(stage);
  hop(stage);
  return gatherThreads(stage, THREADS.few);
}

function slipThroughTime(stage) {
  stage.performer.clearTint();
  stage.performer.loop('idle');
  blink(stage);
  stage.effects.reward(stage.performer.spot, stage.color);
}

function dawn(stage) {
  flashCamera(stage.scene, DURATIONS.slow);
  return bloom(stage);
}

function stayLocked(stage) {
  stage.performer.loop('idle');
  tremble(stage, TREMBLE.faint);
}

function raiseStorm(stage) {
  impact(stage);
  stage.performer.tint(FEEDBACK_COLORS.phaseTint);
  stage.performer.loop('charge');
  tremble(stage, TREMBLE.strong);
  return gatherThreads(stage, THREADS.many);
}

function purify(stage) {
  flashCamera(stage.scene, DURATIONS.slow);
  stage.performer.clearTint();
  celebrate(stage);
  return gatherThreads(stage, THREADS.few);
}

function radiate(stage) {
  stage.performer.loop('charge');
  tremble(stage, TREMBLE.faint);
  return gatherThreads(stage, THREADS.many);
}

function unleash(stage) {
  impact(stage);
  celebrate(stage);
  stage.scene.tweens.add({
    targets: stage.performer.body,
    scale: LOOMING_SCALE,
    duration: DURATIONS.medium,
    ease: EASES.pop,
  });
  return gatherThreads(stage, THREADS.many);
}

function misplace({ scene, performer }, reach) {
  const { body, spot } = performer;
  scene.tweens.add({
    targets: body,
    x: { from: spot.x - reach, to: spot.x + reach },
    scaleX: { from: 1, to: GLITCH.stretch },
    duration: DURATIONS.medium,
    ...STEPPED,
    yoyo: true,
    repeat: FOREVER,
    repeatDelay: DURATIONS.slow,
  });
}

function glitch(stage) {
  stage.performer.loop('idle');
  misplace(stage, GLITCH.faint);
}

function corrupt(stage) {
  stage.performer.loop('charge');
  misplace(stage, GLITCH.strong);
  return gatherThreads(stage, THREADS.few);
}

function crash(stage) {
  impact(stage);
  stage.performer.loop('attack');
  blink(stage);
  misplace(stage, GLITCH.faint);
}

const STILL_SCENE = { pace: PACES.still, entranceAction: 'idle' };
const GENTLE_SCENE = { pace: PACES.calm, entranceAction: 'walk' };
const WILD_SCENE = { pace: PACES.furious, entranceAction: 'walk' };

export const LEGEND_STAGINGS = {
  greet: {
    ...STILL_SCENE,
    entranceAction: 'walk',
    color: FILLS.coin,
    sound: SOUND_EVENTS.itemFound,
    perform: greet,
  },
  memory: {
    ...STILL_SCENE,
    color: FILLS.danger,
    sound: SOUND_EVENTS.revived,
    perform: remember,
  },
  spark: {
    ...WILD_SCENE,
    color: FILLS.coin,
    sound: SOUND_EVENTS.strongHit,
    perform: spark,
  },
  drift: { ...STILL_SCENE, sound: SOUND_EVENTS.itemFound, perform: drift },
  sorrow: {
    ...STILL_SCENE,
    color: FILLS.unknownType,
    sound: SOUND_EVENTS.revived,
    perform: grieve,
  },
  bloom: { ...GENTLE_SCENE, sound: SOUND_EVENTS.levelUp, perform: bloom },
  timeslip: {
    ...GENTLE_SCENE,
    sound: SOUND_EVENTS.evolutionPulse,
    startsDark: true,
    perform: slipThroughTime,
  },
  dawn: {
    ...GENTLE_SCENE,
    color: FILLS.coin,
    sound: SOUND_EVENTS.evolutionDone,
    perform: dawn,
  },
  locked: {
    ...STILL_SCENE,
    sound: SOUND_EVENTS.bossWarning,
    startsDark: true,
    perform: stayLocked,
  },
  storm: { ...WILD_SCENE, sound: SOUND_EVENTS.strongHit, perform: raiseStorm },
  purify: {
    ...GENTLE_SCENE,
    color: FILLS.placeholder,
    sound: SOUND_EVENTS.evolutionDone,
    startsDark: true,
    perform: purify,
  },
  aura: { ...STILL_SCENE, sound: SOUND_EVENTS.bossWarning, perform: radiate },
  unleash: {
    ...WILD_SCENE,
    color: FILLS.danger,
    sound: SOUND_EVENTS.strongHit,
    perform: unleash,
  },
  glitch: { ...STILL_SCENE, sound: SOUND_EVENTS.evolutionPulse, perform: glitch },
  corrupt: {
    ...WILD_SCENE,
    color: FILLS.unknownType,
    sound: SOUND_EVENTS.hurt,
    perform: corrupt,
  },
  crash: { ...WILD_SCENE, sound: SOUND_EVENTS.bossWarning, perform: crash },
};
