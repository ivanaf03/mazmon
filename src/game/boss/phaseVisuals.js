import { flashCamera, shakeCamera } from '../effects/cameraEffects.js';
import { FILLS } from '../ui/theme.js';

const AURA_DEPTH_OFFSET = 1;
const AURA_FEET_OFFSET = 6;
const PULSE_SCALE = 1.4;
const PULSE_MS = 450;
const FLASH_MS = 250;
const SECOND_PHASE_AURA = FILLS.secondPhaseAura;

export function createPhaseVisuals(scene, { boss, visuals }) {
  const { aura: auraSize } = visuals;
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
  const pulse = scene.tweens.add({
    targets: aura,
    scale: PULSE_SCALE,
    duration: PULSE_MS,
    yoyo: true,
    repeat: -1,
    paused: true,
  });

  function enterSecondPhase() {
    boss.actor.setBaseTint(visuals.phaseTint);
    aura.setFillStyle(visuals.phaseTint, auraSize.alpha).setVisible(true);
    pulse.play();
    shakeCamera(scene, visuals.shakeMs, visuals.shakeIntensity);
    flashCamera(scene, FLASH_MS);
  }

  function showType(color) {
    aura.setFillStyle(color, auraSize.alpha);
  }

  function update() {
    aura
      .setPosition(boss.actor.x, boss.actor.y + AURA_FEET_OFFSET)
      .setDepth(boss.actor.depth - AURA_DEPTH_OFFSET);
  }

  function destroy() {
    pulse.remove();
    aura.destroy();
  }

  return { enterSecondPhase, showType, update, destroy };
}
