import { loopNamed } from '../rooms/sceneryTextures.js';

const FOLDER = 'assets/ui/';
const FLAME = { frames: 8, frameMs: 90 };

export const KIT_TEXTURE = 'ui-kit';
export const HALL_TEXTURE = 'menu-hall';
export const CELLAR_TEXTURE = 'menu-cellar';
export const FLAME_ANIMATION = 'ui-flame';

export function queueKitArt(load) {
  load.atlas(KIT_TEXTURE, `${FOLDER}kit.png`, `${FOLDER}kit.json`);
  load.image(HALL_TEXTURE, `${FOLDER}hall.png`);
  load.image(CELLAR_TEXTURE, `${FOLDER}cellar.png`);
}

export function registerKitAnimations(scene) {
  const frames = Array.from({ length: FLAME.frames }, (unused, index) => ({
    key: KIT_TEXTURE,
    frame: `flame-${index}`,
  }));
  loopNamed(scene, { key: FLAME_ANIMATION, frames, frameMs: FLAME.frameMs });
}
