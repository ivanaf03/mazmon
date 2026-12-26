const STILL_SPEED = 1;
const FULL_TURN = Math.PI * 2;
const ANTICIPATING = new Set(['charge', 'attack', 'shoot']);
const HURT = 'hurt';
const SETTINGS_KEY = 'settings';

function angleOf(move) {
  return Math.atan2(move.y, move.x);
}

function turnBetween(from, to) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

export function createMotionFeel(scene, actor, { motion, effects, dustColor }) {
  const pose = { scaleX: 1, scaleY: 1, tilt: 0 };
  let moving = false;
  let heading = 0;
  let nextDustAt = 0;

  function dust() {
    effects.puff({ x: actor.x, y: actor.feetY() }, { color: dustColor, low: true });
  }

  function deform(amount, durationMs) {
    scene.tweens.killTweensOf(pose);
    pose.tilt = 0;
    scene.tweens.add({
      targets: pose,
      scaleX: { from: 1 + amount, to: 1 },
      scaleY: { from: 1 - amount, to: 1 },
      duration: durationMs,
      ease: 'Quad.easeOut',
    });
  }

  function squash() {
    deform(motion.squash.amount, motion.squash.durationMs);
  }

  function react(action) {
    if (ANTICIPATING.has(action))
      deform(motion.anticipation.amount, motion.anticipation.durationMs);
    if (action === HURT) deform(-motion.recoil.amount, motion.recoil.durationMs);
  }

  function breath(now) {
    if (moving) return 1;
    const phase = (now % motion.breathing.periodMs) / motion.breathing.periodMs;
    return 1 + Math.sin(phase * FULL_TURN) * motion.breathing.amount;
  }

  function fall(onDone) {
    scene.tweens.killTweensOf(pose);
    scene.tweens.add({
      targets: [pose],
      scaleX: 0,
      scaleY: 0,
      duration: motion.defeat.durationMs,
      ease: 'Back.easeIn',
      onComplete: onDone,
    });
  }

  function tilt(direction) {
    if (scene.registry.get(SETTINGS_KEY)?.reducedEffects) return;
    const { radians, durationMs } = motion.tilt;
    scene.tweens.add({
      targets: pose,
      tilt: { from: radians * direction, to: 0 },
      duration: durationMs,
      ease: 'Sine.easeOut',
    });
  }

  function changeState(isMoving, now) {
    moving = isMoving;
    squash();
    dust();
    nextDustAt = now + motion.dust.everyMs;
  }

  function follow(move, now) {
    const isMoving = move.x !== 0 || move.y !== 0;
    if (isMoving !== moving) changeState(isMoving, now);
    if (!isMoving) return;
    const turn = turnBetween(heading, angleOf(move));
    heading = angleOf(move);
    if (Math.abs(turn) >= motion.tilt.minimumTurn) tilt(Math.sign(turn));
    const fast = Math.hypot(actor.body.velocity.x, actor.body.velocity.y) > STILL_SPEED;
    if (fast && now >= nextDustAt) {
      dust();
      nextDustAt = now + motion.dust.everyMs;
    }
  }

  return { pose, follow, react, breath, fall };
}
