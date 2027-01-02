import { AMBIENT_LOOPS, FILLS } from './theme.js';

const LANTERN = { glowRadius: 22, coreRadius: 3, bodyWidth: 6, bodyHeight: 9, glowAlpha: 0.45 };
const FLICKER = { lowAlpha: 0.7, ease: 'Sine.easeInOut' };
const FOREVER = -1;
const TRANSPARENT = 0;

export function createLantern(scene, { x, y, depth = 0, delay = 0 }) {
  const glow = scene.add.graphics().setPosition(x, y).setDepth(depth);
  glow.fillRadialGradient(0, 0, 0, LANTERN.glowRadius, [
    { color: FILLS.warmLight.glow, alpha: LANTERN.glowAlpha, offset: 0 },
    { color: FILLS.warmLight.glow, alpha: TRANSPARENT, offset: 1 },
  ]);
  glow.fillCircle(0, 0, LANTERN.glowRadius);
  const body = scene.add
    .rectangle(x, y, LANTERN.bodyWidth, LANTERN.bodyHeight)
    .setStrokeStyle(1, FILLS.frame)
    .setDepth(depth);
  const core = scene.add.circle(x, y, LANTERN.coreRadius, FILLS.warmLight.core).setDepth(depth);
  scene.tweens.add({
    targets: [glow, core],
    alpha: FLICKER.lowAlpha,
    duration: AMBIENT_LOOPS.lightFlicker,
    delay,
    ease: FLICKER.ease,
    yoyo: true,
    repeat: FOREVER,
  });
  return [glow, body, core];
}
