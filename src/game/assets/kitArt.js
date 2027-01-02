const FOLDER = 'assets/ui/';

export const KIT_TEXTURE = 'ui-kit';
export const HALL_TEXTURE = 'menu-hall';
export const CELLAR_TEXTURE = 'menu-cellar';

export function queueKitArt(load) {
  load.atlas(KIT_TEXTURE, `${FOLDER}kit.png`, `${FOLDER}kit.json`);
  load.image(HALL_TEXTURE, `${FOLDER}hall.png`);
  load.image(CELLAR_TEXTURE, `${FOLDER}cellar.png`);
}
