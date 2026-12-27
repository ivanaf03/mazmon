import { LANTERN_FRAME, LANTERN_ROWS, REST_ART_FOLDER } from '../rest/lanternGeometry.js';

export const REST_TEXTURES = Object.freeze({ lantern: 'rest-lantern', light: 'rest-light' });

const FLICKER_RATE = 6;
const FOREVER = -1;

export const lanternAnimation = (state) => `${REST_TEXTURES.lantern}-${state}`;

export function queueRestArt(load) {
  const { width, height } = LANTERN_FRAME;
  load.spritesheet(REST_TEXTURES.lantern, `${REST_ART_FOLDER}lantern.png`, {
    frameWidth: width,
    frameHeight: height,
  });
  load.image(REST_TEXTURES.light, `${REST_ART_FOLDER}light.png`);
}

export function registerRestAnimations(anims) {
  const { flickers } = LANTERN_FRAME;
  Object.entries(LANTERN_ROWS).forEach(([state, row]) => {
    const start = row * flickers;
    anims.create({
      key: lanternAnimation(state),
      frames: anims.generateFrameNumbers(REST_TEXTURES.lantern, {
        start,
        end: start + flickers - 1,
      }),
      frameRate: FLICKER_RATE,
      repeat: FOREVER,
    });
  });
}
