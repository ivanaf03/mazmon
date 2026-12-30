import { MOMENTS } from '../../../core/combat/banter.js';
import { SOUND_EVENTS } from '../../audio/soundEvents.js';
import { DURATIONS, FEEDBACK_COLORS, FILLS } from '../../ui/theme.js';
import { EASES, PACES, gatherThreads, hop, impact, tremble } from './gestures.js';
import { LEGEND_STAGINGS } from './legendStagings.js';

export const ELITE_MOMENTS = Object.freeze({
  guardian: 'guardianIntro',
  master: 'masterIntro',
  champion: 'championIntro',
  plea: 'plea',
});

const RAGE = { scale: 1.2, tremble: 3, threads: { count: 60, radius: 120 } };
const FALL = { drop: 26, angle: -14, alpha: 0.85 };

function present(stage) {
  const { performer, effects, color } = stage;
  impact(stage);
  performer.clearTint();
  performer.playThenIdle('attack');
  effects.reward(performer.spot, color);
}

function enrage(stage) {
  const { scene, performer } = stage;
  impact(stage);
  performer.tint(FEEDBACK_COLORS.phaseTint);
  performer.loop('charge');
  scene.tweens.add({
    targets: performer.body,
    scale: RAGE.scale,
    duration: DURATIONS.medium,
    ease: EASES.pop,
  });
  tremble(stage, RAGE.tremble);
  return gatherThreads(stage, RAGE.threads);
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
    ease: EASES.hop,
  });
}

function gloat(stage) {
  const { performer, effects, color } = stage;
  impact(stage);
  performer.playThenIdle('attack');
  effects.reward(performer.spot, color);
  hop(stage);
}

const ENTRANCE = {
  pace: PACES.calm,
  sound: SOUND_EVENTS.strongHit,
  startsDark: true,
  entranceAction: 'walk',
  perform: present,
};

export const STAGINGS = {
  ...LEGEND_STAGINGS,
  [MOMENTS.intro]: ENTRANCE,
  [ELITE_MOMENTS.guardian]: ENTRANCE,
  [ELITE_MOMENTS.master]: ENTRANCE,
  [ELITE_MOMENTS.champion]: ENTRANCE,
  [ELITE_MOMENTS.plea]: LEGEND_STAGINGS.bloom,
  [MOMENTS.rage]: {
    pace: PACES.furious,
    color: FILLS.danger,
    sound: SOUND_EVENTS.bossWarning,
    entranceAction: 'walk',
    perform: enrage,
  },
  [MOMENTS.defeat]: {
    pace: PACES.still,
    color: FILLS.unknownType,
    sound: SOUND_EVENTS.hurt,
    entranceAction: 'idle',
    perform: collapse,
  },
  [MOMENTS.triumph]: {
    pace: PACES.calm,
    sound: SOUND_EVENTS.strongHit,
    entranceAction: 'walk',
    perform: gloat,
  },
};
