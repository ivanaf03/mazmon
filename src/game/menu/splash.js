import { AMBIENT_LOOPS, SPACING, TEXT_STYLES } from '../ui/theme.js';

const TILT_DEGREES = -8;
const PULSE = { scale: 1.06, ease: 'Sine.easeInOut' };
const FOREVER = -1;

export function createSplash(scene, { x, y, width, message }) {
  const splash = scene.add
    .text(x, y, message, {
      ...TEXT_STYLES.chip,
      color: TEXT_STYLES.accent.color,
      align: 'center',
      wordWrap: { width },
      lineSpacing: -SPACING.tiny,
    })
    .setOrigin(0.5)
    .setAngle(TILT_DEGREES);
  scene.tweens.add({
    targets: splash,
    scale: PULSE.scale,
    duration: AMBIENT_LOOPS.splashPulse,
    ease: PULSE.ease,
    yoyo: true,
    repeat: FOREVER,
  });
  return splash;
}
