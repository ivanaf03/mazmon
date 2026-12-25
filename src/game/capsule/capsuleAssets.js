import { CAPSULE_TEXTURES, HELP_ICON_SIZE, LANTERN_SIZE, MINI_MACHINE } from './machineGeometry.js';

export const capsuleKey = (name) => `capsule-${name}`;

const urlOf = (name) => `${CAPSULE_TEXTURES.folder}${name}.png`;

const SHEETS = {
  [CAPSULE_TEXTURES.lantern]: { frameWidth: LANTERN_SIZE.width, frameHeight: LANTERN_SIZE.height },
  [CAPSULE_TEXTURES.helpIcons]: { frameWidth: HELP_ICON_SIZE, frameHeight: HELP_ICON_SIZE },
};

const IMAGES = [
  ...CAPSULE_TEXTURES.layers,
  ...CAPSULE_TEXTURES.parts,
  CAPSULE_TEXTURES.light,
  CAPSULE_TEXTURES.workshop,
];

export function queueCapsuleArt(load) {
  IMAGES.forEach((name) => load.image(capsuleKey(name), urlOf(name)));
  Object.entries(SHEETS).forEach(([name, frames]) =>
    load.spritesheet(capsuleKey(name), urlOf(name), frames),
  );
}

export function queueMiniMachine(load) {
  const { mini } = CAPSULE_TEXTURES;
  load.spritesheet(capsuleKey(mini), urlOf(mini), {
    frameWidth: MINI_MACHINE.width,
    frameHeight: MINI_MACHINE.height,
  });
}

export function releaseCapsuleArt(textures) {
  [...IMAGES, ...Object.keys(SHEETS)].forEach((name) => textures.remove(capsuleKey(name)));
}
