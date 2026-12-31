import Phaser from 'phaser';
import { usesReducedEffects } from './reducedEffects.js';
import { DEPTHS, FILLS } from './theme.js';
import { centerOfArea, coverOf, layoutOf } from './viewport.js';

const DIAMETERS = 2;
const EASE = Phaser.Math.Easing.Sine.InOut;

function farthestCorner({ x, y }, cover) {
  const width = Math.max(x - cover.x, cover.x + cover.width - x);
  const height = Math.max(y - cover.y, cover.y + cover.height - y);
  return Math.hypot(width, height);
}

function createIris(scene, center) {
  const reach = farthestCorner(center, coverOf(scene));
  const ring = scene.add.graphics(center).setDepth(DEPTHS.iris);
  return (openness) => {
    const hole = reach * openness;
    ring.clear();
    ring.lineStyle(reach - hole, FILLS.background);
    ring.strokeCircle(0, 0, (reach + hole) / DIAMETERS);
  };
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
