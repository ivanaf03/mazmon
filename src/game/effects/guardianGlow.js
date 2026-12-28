import { AMBIENT_LOOPS, FILLS } from '../ui/theme.js';
import { usesReducedEffects } from '../ui/reducedEffects.js';

const BEHIND = 0.02;
const PULSE_EASE = 'Sine.easeInOut';
const TRANSPARENT = 0;

export function createGuardianGlow(scene, actor, { radius, alpha, dimAlpha, scale }) {
  const color = FILLS.guardianGlow;
  const halo = scene.add
    .circle(actor.x, actor.y, radius)
    .setFillRadialGradient(radius, radius, 0, radius, [color, { color, alpha: TRANSPARENT }])
    .setAlpha(alpha)
    .setDepth(actor.feetY());
  actor.look.setOutlineColor(color);
  if (!usesReducedEffects(scene)) {
    scene.tweens.add({
      targets: halo,
      alpha: dimAlpha,
      scale,
      duration: AMBIENT_LOOPS.guardianPulse / 2,
      ease: PULSE_EASE,
      yoyo: true,
      repeat: -1,
    });
  }
  return {
    update: () => halo.setPosition(actor.x, actor.y).setDepth(actor.depth - BEHIND),
    destroy() {
      scene.tweens.killTweensOf(halo);
      halo.destroy();
    },
  };
}
