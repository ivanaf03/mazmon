const STILL_SPEED = 1;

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

  function squash() {
    const { amount, durationMs } = motion.squash;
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

  function tilt(direction) {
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

  return { pose, follow };
}
