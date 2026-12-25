import { FILLS } from '../theme.js';
import { VIEW, coverOf } from '../viewport.js';
import { createPanel } from './panel.js';

export function addDim(scene, alpha = FILLS.dim.alpha) {
  const cover = coverOf(scene);
  return scene.add
    .rectangle(cover.x, cover.y, cover.width, cover.height, FILLS.dim.color, alpha)
    .setOrigin(0);
}

export function centeredArea(width, height) {
  return { x: (VIEW.width - width) / 2, y: (VIEW.height - height) / 2, width, height };
}

export function addCenteredPanel(scene, width, height) {
  const area = centeredArea(width, height);
  createPanel(scene, area);
  return area;
}
