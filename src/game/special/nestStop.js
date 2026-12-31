import { MOMENTS } from '../../core/combat/banter.js';
import { MUSIC_TRACKS, SOUND_EVENTS } from '../audio/soundEvents.js';
import { createCinematics } from '../boss/cinematic/cinematics.js';
import { ELITE_MOMENTS } from '../boss/cinematic/stagings.js';
import { playBlast } from '../effects/blast.js';
import { shakeCamera } from '../effects/cameraEffects.js';
import { fillTemplate } from '../ui/format.js';
import { showNotice } from '../ui/notice.js';
import { DURATIONS, FILLS } from '../ui/theme.js';
import { createHost } from './host.js';
import { decorateNest } from './nestDecor.js';

const SHAKE_INTENSITY = 0.004;
const WHEN_ALL_FALL = 0;

export function createNestStop(scene, context) {
  const { flow, squad, visit, balance, text, audio, effects, springAmbush } = context;
  decorateNest(scene, context);
  if (flow.isCleared()) return null;
  const lines = text.run.nest;
  const color = FILLS.minimap.markers.nest;
  const host = createHost(scene, context, { color, describe: () => lines.prompt });
  const cinematics = createCinematics(scene);
  audio.prepareMusic(MUSIC_TRACKS.duel);
  let isAsleep = true;

  function announce({ index, count }) {
    showNotice(scene, fillTemplate(lines.rounds[index], { count }));
  }

  function wake() {
    isAsleep = false;
    host.leave();
    flow.springFight();
    springAmbush({
      maxAlive: Math.max(...visit.ambush.map((wave) => wave.length)),
      callAt: WHEN_ALL_FALL,
      onWave: announce,
    });
    audio.play(SOUND_EVENTS.bossWarning);
    audio.playMusic(MUSIC_TRACKS.duel);
    shakeCamera(scene, DURATIONS.medium, SHAKE_INTENSITY);
  }

  function sayGoodbye(onDone) {
    if (!squad.fighter.alive) return;
    const pokemon = visit.host;
    audio.playMusic(visit.environment.music);
    cinematics.play({ pokemon, moment: MOMENTS.defeat, line: lines.defeat });
    cinematics.play({ pokemon, moment: ELITE_MOMENTS.plea, line: lines.plea, onDone });
  }

  return {
    update(actor) {
      if (isAsleep) host.update(actor);
    },
    interact() {
      if (isAsleep && host.isNear(squad.fighter.actor)) wake();
    },
    onLastDefeat({ actor }, onDone) {
      playBlast(scene, {
        target: actor,
        color,
        effects,
        rules: balance.boss,
        onDone: () => sayGoodbye(onDone),
      });
    },
  };
}
