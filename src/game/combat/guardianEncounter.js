import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { ELITE_MOMENTS } from '../boss/cinematic/stagings.js';
import { fillTemplate } from '../ui/format.js';
import { showNotice } from '../ui/notice.js';
import { DURATIONS } from '../ui/theme.js';
import { createAlpha } from './alpha.js';
import { createBanter } from './banter.js';
import { createEliteIntro } from './eliteIntro.js';
import { createSummons } from './summons.js';

const FIRST_ROW = 0;
const NORMAL_PACE = 1;

export function createGuardianEncounter(scene, context) {
  const { guardian, level, balance, text, audio, colorOf, banterRoll, onIntro } = context;
  const { pokemon } = guardian;
  const { name, types } = pokemon;
  const { escorts, multipliers } = balance.dungeon.guardians;
  const lines = text.run.guardianLines;
  const alpha = createAlpha(scene, context, {
    pokemon,
    level,
    multipliers,
    traits: { isGuardian: true },
    row: FIRST_ROW,
  });
  const { fighter } = alpha;
  const summons = createSummons(scene, {
    ...context,
    rules: escorts,
    summoners: [
      {
        fighter,
        level,
        pool: guardian.escorts,
        intervalMultiplier: NORMAL_PACE,
        color: colorOf(types[0]),
      },
    ],
  });
  const intro = createEliteIntro(scene, {
    moment: ELITE_MOMENTS.guardian,
    lines: lines.intro,
    roll: banterRoll,
  });
  createBanter(scene, {
    speaker: { fighter, name, lines },
    events: context.combat.events,
    rules: balance.banter,
    roll: banterRoll,
    now: context.now,
  });

  function begin() {
    onIntro(false);
    showNotice(scene, fillTemplate(text.run.guardianAwaits, { name }));
  }

  return {
    start() {
      onIntro(true);
      audio.play(SOUND_EVENTS.bossWarning);
      scene.time.delayedCall(DURATIONS.slow, () => intro.play([pokemon], begin));
    },
    update(delta) {
      if (!fighter.alive) return;
      alpha.update();
      summons.update(delta);
    },
    onDefeat() {
      alpha.dismiss();
      summons.dismiss();
      showNotice(scene, fillTemplate(text.run.guardianDefeated, { name }));
    },
  };
}
