import { CELLAR_TEXTURE, KIT_TEXTURE } from '../../assets/kitArt.js';
import { addTorches } from '../../menu/torch.js';
import { FILLS } from '../theme.js';
import { centerOfArea, coverOf, layoutOf } from '../viewport.js';

const BEAM = { frame: 'beam', height: 17 };

export function addWall(scene, tint = FILLS.cellar) {
  const { x, y } = centerOfArea(layoutOf(scene));
  const cover = coverOf(scene);
  const image = scene.add.image(x, y, CELLAR_TEXTURE).setTint(tint);
  return image.setScale(Math.max(1, cover.width / image.width, cover.height / image.height));
}

export function addBackdrop(scene) {
  addWall(scene);
  addTorches(scene);
}

function addBeam(scene, { y, outerY }) {
  const { x, width } = coverOf(scene);
  const outside = scene.add
    .rectangle(x, outerY, width, Math.abs(coverOf(scene).y), FILLS.background)
    .setOrigin(0);
  const beam = scene.add
    .tileSprite(x, y, Math.ceil(width), BEAM.height, KIT_TEXTURE, BEAM.frame)
    .setOrigin(0);
  return { outside, beam };
}

export function addHeaderBeam(scene) {
  addBeam(scene, { y: 0, outerY: coverOf(scene).y });
}

export function addFooterBeam(scene) {
  const { height } = layoutOf(scene);
  addBeam(scene, { y: height - BEAM.height, outerY: height }).beam.setFlipY(true);
}

export function addPage(scene) {
  addWall(scene);
  addHeaderBeam(scene);
}
