import { flashCamera, shakeCamera } from '../effects/cameraEffects.js';
import { createEliteAura } from '../effects/eliteAura.js';
import { DURATIONS, FEEDBACK_COLORS, FILLS } from '../ui/theme.js';

const AURA_DEPTH_OFFSET = 1;
const AURA_FEET_OFFSET = 6;
const PULSE_SCALE = 1.4;
const PULSE_MS = DURATIONS.slow;
const FLASH_MS = DURATIONS.medium;
const SECOND_PHASE_AURA = FILLS.secondPhaseAura;

export function createPhaseVisuals(scene, { boss, visuals, elite }) {
  const { aura: auraSize } = visuals;
  const eliteAura = createEliteAura(scene, boss.actor, elite);
  const aura = scene.add
    .ellipse(
      boss.actor.x,
      boss.actor.y,
      auraSize.width,
      auraSize.height,
      SECOND_PHASE_AURA,
      auraSize.alpha,
    )
    .setVisible(false);
  let isSurvivor = false;
  const pulse = scene.tweens.add({
    targets: aura,
    scale: PULSE_SCALE,
    duration: PULSE_MS,
    yoyo: true,
    repeat: -1,
    paused: true,
  });

  function dressIn(color) {
    boss.actor.setBaseTint(color);
    aura.setFillStyle(color, auraSize.alpha).setVisible(true);
    pulse.play();
  }

  function enterSecondPhase() {
    if (!isSurvivor) dressIn(FEEDBACK_COLORS.phaseTint);
    shakeCamera(scene, visuals.shakeMs, visuals.shakeIntensity);
    flashCamera(scene, FLASH_MS);
  }

  function showSurvivor() {
    isSurvivor = true;
    dressIn(FEEDBACK_COLORS.survivorTint);
    flashCamera(scene, FLASH_MS);
  }

  function showType(color) {
    aura.setFillStyle(color, auraSize.alpha).setVisible(true);
    pulse.play();
  }

  function update() {
    eliteAura.update();
    aura
      .setPosition(boss.actor.x, boss.actor.y + AURA_FEET_OFFSET)
      .setDepth(boss.actor.depth - AURA_DEPTH_OFFSET);
  }

  function destroy() {
    pulse.remove();
    aura.destroy();
    eliteAura.destroy();
  }

  return { enterSecondPhase, showSurvivor, showType, update, destroy };
}
