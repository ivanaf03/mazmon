import { playBlast } from '../effects/blast.js';
import { shakeCamera } from '../effects/cameraEffects.js';
import { playSlowMotion } from '../effects/slowMotion.js';
import { fillTemplate, formatPercent } from '../ui/format.js';
import { AMBIENT_LOOPS, COLORS, DURATIONS, TEXT_STYLES } from '../ui/theme.js';
import { BANNER_PLACES, openBanner } from './bossBanner.js';

const FULL_PERCENT = 100;
const BANNER_HOLD_MS = AMBIENT_LOOPS.noticeHold;
const VICTORY_TITLE = { ...TEXT_STYLES.title, color: COLORS.highlight };
const TRIUMPH_TITLE = { ...TEXT_STYLES.title, color: COLORS.danger };

function showBriefly(scene, banner) {
  const shown = openBanner(scene, banner);
  scene.time.delayedCall(BANNER_HOLD_MS, shown.close);
}

export function playBossVictory(scene, context) {
  const { boss, squad, rules, banner, effects, color, lastWords, onDone } = context;

  function celebrate() {
    if (squad.fighter.alive) {
      squad.heal(rules.victory.healRatio);
      effects.heal(squad.fighter.actor);
    }
    showBriefly(scene, { ...banner, titleStyle: VICTORY_TITLE, place: BANNER_PLACES.top });
    onDone();
  }

  playBlast(scene, {
    target: boss.actor,
    color,
    effects,
    rules,
    onDone: () => lastWords(celebrate),
  });
}

export function playBossTriumph(scene, { triumph, banner, visuals, lastWords, onDone }) {
  shakeCamera(scene, visuals.shakeMs, visuals.shakeIntensity);
  const shown = openBanner(scene, { ...banner, titleStyle: TRIUMPH_TITLE });
  playSlowMotion(scene, triumph, () => {
    shown.close();
    scene.time.delayedCall(DURATIONS.medium, () => lastWords(onDone));
  });
}

export function victoryBanner({ text, wording, ratio, accent }) {
  const percent = formatPercent(ratio * FULL_PERCENT, text);
  return {
    title: fillTemplate(wording.victory, { name: wording.name }),
    subtitle: fillTemplate(text.boss.victorySubtitle, { percent }),
    accent,
  };
}
