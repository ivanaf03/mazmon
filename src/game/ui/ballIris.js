import Phaser from 'phaser';
import { usesReducedEffects } from './reducedEffects.js';
import { DEPTHS, FILLS } from './theme.js';
import { centerOfArea, coverOf, layoutOf } from './viewport.js';

const BALL = { button: 14, rim: 3, band: 6 };
const DIAMETERS = 2;
const HALF_TURN = Math.PI;
const EASE = Phaser.Math.Easing.Sine.InOut;

function farthestCorner({ x, y }, cover) {
  const width = Math.max(x - cover.x, cover.x + cover.width - x);
  const height = Math.max(y - cover.y, cover.y + cover.height - y);
  return Math.hypot(width, height);
}

function drawHalf(ring, { inner, reach, color, from }) {
  ring.lineStyle(reach - inner, color);
  ring.beginPath();
  ring.arc(0, 0, (reach + inner) / DIAMETERS, from, from + HALF_TURN);
  ring.strokePath();
}

function drawBall(ring, { hole, reach }) {
  const inner = hole + BALL.rim;
  const { top, bottom, band } = FILLS.irisBall;
  ring.clear();
  if (inner >= reach) return;
  drawHalf(ring, { inner, reach, color: top, from: HALF_TURN });
  drawHalf(ring, { inner, reach, color: bottom, from: 0 });
  ring.fillStyle(band);
  ring.fillRect(-reach, -BALL.band / DIAMETERS, reach - hole, BALL.band);
  ring.fillRect(hole, -BALL.band / DIAMETERS, reach - hole, BALL.band);
  ring.lineStyle(BALL.rim, band);
  ring.strokeCircle(0, 0, hole + BALL.rim / DIAMETERS);
}

function createIris(scene, center) {
  const reach = farthestCorner(center, coverOf(scene));
  const ring = scene.add.graphics(center).setDepth(DEPTHS.iris);
  return (openness) =>
    drawBall(ring, { hole: BALL.button + (reach - BALL.button) * openness, reach });
}

const noIris = () => {};

export function closeIris(scene, center = centerOfArea(layoutOf(scene))) {
  if (usesReducedEffects(scene)) return noIris;
  const show = createIris(scene, center);
  return (camera, progress) => show(1 - EASE(progress));
}

export function openIris(scene, center = centerOfArea(layoutOf(scene))) {
  if (usesReducedEffects(scene)) return noIris;
  const show = createIris(scene, center);
  return (camera, progress) => show(EASE(progress));
}
