import { KIT_TEXTURE } from '../../assets/kitArt.js';
import { coverOf } from '../viewport.js';

const EDGE = 16;
const CHAIN = { inset: 24, width: 6 };

function addChain(scene, { x, bottom }) {
  const { y: top } = coverOf(scene);
  scene.add
    .tileSprite(x, bottom, CHAIN.width, Math.ceil(bottom - top), KIT_TEXTURE, 'chain')
    .setOrigin(0.5, 1);
}

export function createHangingBoard(scene, { x, y, width, height }) {
  [x + CHAIN.inset, x + width - CHAIN.inset].forEach((chainX) =>
    addChain(scene, { x: chainX, bottom: y }),
  );
  return scene.add
    .nineslice(x, y, KIT_TEXTURE, 'board', width, height, EDGE, EDGE, EDGE, EDGE, true, true)
    .setOrigin(0);
}
