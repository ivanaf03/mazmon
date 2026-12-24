import { knockbackVelocity } from '../../core/combat/knockback.js';

export function flashShape(scene, shape, normalColor, feedback) {
  shape.setFillStyle(feedback.flashColor);
  scene.time.delayedCall(feedback.flashMs, () => shape.setFillStyle(normalColor));
}

export function applyKnockback(scene, shape, source, knockback) {
  const velocity = knockbackVelocity(source, shape, knockback.speed);
  shape.body.setVelocity(velocity.x, velocity.y);
  return scene.time.now + knockback.durationMs;
}

export function shakeCamera(scene, feedback) {
  scene.cameras.main.shake(feedback.shakeMs, feedback.shakeIntensity);
}
