import { drawSparks } from '../attacks/drawing.js';
import { shakeCamera } from './cameraEffects.js';

function scaledKnockback(knockback, scale) {
  return { speed: knockback.speed * scale, durationMs: knockback.durationMs };
}

export function createHitFeedback(scene, { config, flashes, hurtRadius, now }) {
  const { critical } = config;
  const criticalSparks = {
    count: critical.sparks,
    length: critical.sparkLength,
    color: critical.color,
  };

  function sparks(actor, { count, length, color }) {
    if (count === 0) return;
    const center = { x: actor.x, y: actor.y };
    const spark = { count, innerRadius: hurtRadius, length, color };
    flashes.show((graphics) => drawSparks(graphics, center, spark), config.sparkMs);
  }

  function shakeIfPlayer(target) {
    if (target.shakesCamera) shakeCamera(scene, config.shakeMs, config.shakeIntensity);
  }

  function showStrike(target, { damage, origin, color }) {
    const style = config.matchups[damage.matchup];
    target.actor.flash(style);
    if (target.knockback)
      target.actor.knockBack(
        origin,
        scaledKnockback(target.knockback, style.knockbackScale),
        now(),
      );
    sparks(target.actor, { count: style.sparks, length: config.sparkLength, color });
    if (damage.critical) sparks(target.actor, criticalSparks);
    shakeIfPlayer(target);
  }

  function showContact(target, source) {
    target.actor.flash(config.matchups.neutral);
    if (target.knockback) target.actor.knockBack(source, target.knockback, now());
    shakeIfPlayer(target);
  }

  function showTick(target) {
    target.actor.flash(config.matchups.resisted);
  }

  return { showStrike, showContact, showTick };
}
