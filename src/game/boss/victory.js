import { healLiving } from '../../core/run/team.js';
import { flashCamera } from '../effects/cameraEffects.js';
import { fillTemplate, formatPercent } from '../ui/format.js';
import { showNotice } from '../ui/notice.js';

const NORMAL_SPEED = 1;
const FULL_PERCENT = 100;
const FLASH_MS = 400;

function setSlowMotion(scene, scale) {
  scene.speedScale = scale;
  scene.tweens.timeScale = scale;
  scene.physics.world.timeScale = NORMAL_SPEED / scale;
}

export function playBossVictory(scene, { squad, victory, message, onDone }) {
  setSlowMotion(scene, victory.slowMotionScale);
  flashCamera(scene, FLASH_MS);
  scene.time.delayedCall(victory.slowMotionMs, () => {
    setSlowMotion(scene, NORMAL_SPEED);
    if (squad.fighter.alive) squad.apply((team) => healLiving(team, victory.healRatio));
    showNotice(scene, message);
    onDone();
  });
}

export function victoryMessage({ template, name, ratio, text }) {
  return fillTemplate(template, { name, percent: formatPercent(ratio * FULL_PERCENT, text) });
}
