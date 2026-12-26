import { MOMENTS } from '../../../core/combat/banter.js';
import { SOUND_EVENTS } from '../../audio/soundEvents.js';
import { flashCamera, shakeCamera } from '../../effects/cameraEffects.js';
import { DURATIONS, FEEDBACK_COLORS, FILLS } from '../../ui/theme.js';

const CALM = 1;
const FURIOUS = 2.2;
const STILL = 0;
const FOREVER = -1;
const RAGE = { scale: 1.2, tremble: 3, threads: { count: 60, radius: 120 } };
const FALL = { drop: 26, angle: -14, alpha: 0.85 };
const HOP = { height: 18, repeat: 2 };
const POP_EASE = 'Back.easeOut';
const HOP_EASE = 'Quad.easeOut';

function impact({ scene, visuals }) {
  shakeCamera(scene, visuals.shakeMs, visuals.shakeIntensity);
  flashCamera(scene, DURATIONS.medium);
}

function present({ performer, effects, color, ...stage }) {
  impact(stage);
  performer.clearTint();
  performer.playThenIdle('attack');
  effects.reward(performer.spot, color);
}

function enrage({ scene, performer, effects, color, ...stage }) {
  impact({ scene, ...stage });
  performer.tint(FEEDBACK_COLORS.phaseTint);
  performer.loop('charge');
  const { body, spot } = performer;
  scene.tweens.add({
    targets: body,
    scale: RAGE.scale,
    duration: DURATIONS.medium,
    ease: POP_EASE,
  });
  scene.tweens.add({
    targets: body,
    x: { from: spot.x - RAGE.tremble, to: spot.x + RAGE.tremble },
    duration: DURATIONS.fast / 2,
    yoyo: true,
    repeat: FOREVER,
  });
  return effects.threads(spot, { ...RAGE.threads, color, lifeMs: DURATIONS.slow });
}

function collapse({ scene, performer, effects, color }) {
  performer.playOnce('hurt');
  performer.tint(FEEDBACK_COLORS.matchups.resisted);
  performer.hideEchoes();
  effects.defeat(performer.spot, color);
  scene.tweens.add({
    targets: performer.body,
    y: performer.spot.y + FALL.drop,
    angle: FALL.angle,
    alpha: FALL.alpha,
    duration: DURATIONS.slow,
    ease: HOP_EASE,
  });
}

function gloat({ scene, performer, effects, color, ...stage }) {
  impact({ scene, ...stage });
  performer.playThenIdle('attack');
  effects.reward(performer.spot, color);
  scene.tweens.add({
    targets: performer.body,
    y: performer.spot.y - HOP.height,
    duration: DURATIONS.fast,
    ease: HOP_EASE,
    yoyo: true,
    repeat: HOP.repeat,
  });
}

export const STAGINGS = {
  [MOMENTS.intro]: {
    pace: CALM,
    sound: SOUND_EVENTS.strongHit,
    startsDark: true,
    entranceAction: 'walk',
    perform: present,
  },
  [MOMENTS.rage]: {
    pace: FURIOUS,
    color: FILLS.danger,
    sound: SOUND_EVENTS.bossWarning,
    entranceAction: 'walk',
    perform: enrage,
  },
  [MOMENTS.defeat]: {
    pace: STILL,
    color: FILLS.unknownType,
    sound: SOUND_EVENTS.hurt,
    entranceAction: 'idle',
    perform: collapse,
  },
  [MOMENTS.triumph]: {
    pace: CALM,
    sound: SOUND_EVENTS.strongHit,
    entranceAction: 'walk',
    perform: gloat,
  },
};
