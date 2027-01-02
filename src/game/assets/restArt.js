import { REST_ART_FOLDER, SHRINE_FRAME, SHRINE_ROWS } from '../rest/shrineGeometry.js';

export const REST_TEXTURES = Object.freeze({ shrine: 'rest-shrine', light: 'rest-light' });

const GLIMMER_RATE = 6;
const FOREVER = -1;

export const shrineAnimation = (state) => `${REST_TEXTURES.shrine}-${state}`;

export function queueRestArt(load) {
  const { width, height } = SHRINE_FRAME;
  load.spritesheet(REST_TEXTURES.shrine, `${REST_ART_FOLDER}shrine.png`, {
    frameWidth: width,
    frameHeight: height,
  });
  load.image(REST_TEXTURES.light, `${REST_ART_FOLDER}light.png`);
}

export function registerRestAnimations(anims) {
  const { glimmers } = SHRINE_FRAME;
  Object.entries(SHRINE_ROWS).forEach(([state, row]) => {
    const start = row * glimmers;
    anims.create({
      key: shrineAnimation(state),
      frames: anims.generateFrameNumbers(REST_TEXTURES.shrine, {
        start,
        end: start + glimmers - 1,
      }),
      frameRate: GLIMMER_RATE,
      repeat: FOREVER,
    });
  });
}
