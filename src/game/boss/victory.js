import { pointAt } from '../../core/combat/geometry.js';
import { flashCamera, shakeCamera } from '../effects/cameraEffects.js';
import { fillTemplate, formatPercent } from '../ui/format.js';
import { AMBIENT_LOOPS, COLORS, DURATIONS, TEXT_STYLES } from '../ui/theme.js';
import { BANNER_PLACES, openBanner } from './bossBanner.js';

const NORMAL_SPEED = 1;
const FULL_PERCENT = 100;
const FULL_TURN = Math.PI * 2;
const FLASH_MS = DURATIONS.slow;
const BANNER_HOLD_MS = AMBIENT_LOOPS.noticeHold;
const VICTORY_TITLE = { ...TEXT_STYLES.title, color: COLORS.highlight };
const TRIUMPH_TITLE = { ...TEXT_STYLES.title, color: COLORS.danger };

function setSlowMotion(scene, scale) {
  scene.speedScale = scale;
  scene.tweens.timeScale = scale;
  scene.physics.world.timeScale = NORMAL_SPEED / scale;
}

function burstAround(scene, { effects, center, color, victory }) {
  for (let index = 0; index < victory.bursts; index += 1) {
    const angle = (FULL_TURN * index) / victory.bursts;
    const position = pointAt(center, angle, victory.burstSpread);
    scene.time.delayedCall(DURATIONS.fast * (index + 1), () => effects.defeat(position, color));
  }
}

function showBriefly(scene, banner) {
  const shown = openBanner(scene, banner);
  scene.time.delayedCall(BANNER_HOLD_MS, shown.close);
}

export function playBossVictory(scene, context) {
  const { boss, squad, victory, banner, effects, visuals, color, lastWords, onDone } = context;
  const center = { x: boss.actor.x, y: boss.actor.y };
  setSlowMotion(scene, victory.slowMotionScale);
  flashCamera(scene, FLASH_MS);
  shakeCamera(scene, DURATIONS.slow, visuals.shakeIntensity);
  burstAround(scene, { effects, center, color, victory });
  scene.time.delayedCall(victory.slowMotionMs, () => {
    setSlowMotion(scene, NORMAL_SPEED);
    lastWords(() => {
      if (squad.fighter.alive) {
        squad.heal(victory.healRatio);
        effects.heal(squad.fighter.actor);
      }
      showBriefly(scene, { ...banner, titleStyle: VICTORY_TITLE, place: BANNER_PLACES.top });
      onDone();
    });
  });
}

export function playBossTriumph(scene, { triumph, banner, visuals, lastWords, onDone }) {
  setSlowMotion(scene, triumph.slowMotionScale);
  shakeCamera(scene, visuals.shakeMs, visuals.shakeIntensity);
  const shown = openBanner(scene, { ...banner, titleStyle: TRIUMPH_TITLE });
  scene.time.delayedCall(triumph.slowMotionMs, () => {
    setSlowMotion(scene, NORMAL_SPEED);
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
