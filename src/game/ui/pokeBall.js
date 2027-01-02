import { usesReducedEffects } from './reducedEffects.js';
import { AMBIENT_LOOPS, CAPSULE_ART, DURATIONS } from './theme.js';

const BALL = { radius: 8, band: 2, button: 2, buttonRim: 1, outline: 1 };
const SHAKE_ANGLE = 16;
const HALF_TURN = Math.PI;
const HALF = 2;
const FOREVER = -1;

function fillHalf(ball, { color, from }) {
  ball.fillStyle(color);
  ball.slice(0, -BALL.radius, BALL.radius, from, from + HALF_TURN);
  ball.fillPath();
}

function drawBall(ball) {
  const { shell, band, button, kinds } = CAPSULE_ART.ball;
  const center = -BALL.radius;
  fillHalf(ball, { color: kinds.poke.mid, from: HALF_TURN });
  fillHalf(ball, { color: shell.mid, from: 0 });
  ball.fillStyle(band);
  ball.fillRect(-BALL.radius, center - BALL.band / HALF, BALL.radius * HALF, BALL.band);
  ball.lineStyle(BALL.outline, CAPSULE_ART.outline);
  ball.strokeCircle(0, center, BALL.radius);
  ball.fillCircle(0, center, BALL.button + BALL.buttonRim);
  ball.fillStyle(button.lit);
  ball.fillCircle(0, center, BALL.button);
}

export function shakeLikeCapture(scene, target, { delay = 0 } = {}) {
  if (usesReducedEffects(scene)) return;
  scene.tweens.add({
    targets: target,
    angle: [0, SHAKE_ANGLE, -SHAKE_ANGLE, 0],
    interpolation: 'linear',
    duration: DURATIONS.slow,
    delay,
    repeat: FOREVER,
    repeatDelay: AMBIENT_LOOPS.ballRock,
    ease: 'Sine.easeInOut',
  });
}

export function createPokeBall(scene, { x, y, delay = 0 }) {
  const ball = scene.add.graphics().setPosition(x, y + BALL.radius);
  drawBall(ball);
  shakeLikeCapture(scene, ball, { delay });
  return ball;
}
