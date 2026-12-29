import { FEEDBACK_COLORS } from '../ui/theme.js';
import { shakeCamera } from './cameraEffects.js';

function scaledKnockback(knockback, scale) {
  return { speed: knockback.speed * scale, durationMs: knockback.durationMs };
}

export function createHitFeedback(scene, { config, effects, now }) {
  function sparks(actor, { count, color }) {
    if (count > 0) effects.burst({ x: actor.x, y: actor.y }, { color, count });
  }

  function shakeIfPlayer(target) {
    if (target.shakesCamera) shakeCamera(scene, config.shakeMs, config.shakeIntensity);
  }

  function recoil(target, origin, { scale, impact }) {
    if (impact < config.minimumRecoilImpact) return;
    if (target.knockback)
      target.actor.knockBack(origin, scaledKnockback(target.knockback, scale * impact), now());
    shakeIfPlayer(target);
  }

  function showStrike(target, { damage, origin, color, impact }) {
    const style = {
      ...config.matchups[damage.matchup],
      flashColor: FEEDBACK_COLORS.matchups[damage.matchup],
    };
    target.actor.flash(style);
    recoil(target, origin, { scale: style.knockbackScale, impact });
    sparks(target.actor, { count: style.sparks, color });
    if (damage.critical)
      sparks(target.actor, { count: config.critical.sparks, color: FEEDBACK_COLORS.critical });
  }

  function showContact(target, source) {
    target.actor.flash({
      ...config.matchups.neutral,
      flashColor: FEEDBACK_COLORS.matchups.neutral,
    });
    if (target.knockback) target.actor.knockBack(source, target.knockback, now());
    shakeIfPlayer(target);
  }

  function showTick(target) {
    target.actor.flash({
      ...config.matchups.resisted,
      flashColor: FEEDBACK_COLORS.matchups.resisted,
    });
  }

  function showRupture(target) {
    const { x, y } = target.actor;
    const { radius, count } = config.rupture;
    const color = FEEDBACK_COLORS.statuses.toxin;
    effects.flash({ x, y }, { color, radius });
    effects.burst({ x, y }, { color, count, distance: radius });
    shakeIfPlayer(target);
  }

  return { showStrike, showContact, showTick, showRupture };
}
